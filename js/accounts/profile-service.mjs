// Servicio desacoplado de estado de cuenta, perfil, resultados del test y preferencias.
// Mantiene un contador de versión de sesión para descartar respuestas tardías y limpiar
// datos privados inmediatamente al cerrar sesión o cambiar de usuario.
import { DEFAULT_CLASS_IDS } from './profile-validation.mjs';
import { buildCharacterCreationSuggestion } from './profile-contracts.mjs';
import { createDisabledProfileAdapter } from './supabase-profile-adapter.mjs';

const STALE_SESSION_RESULT = Object.freeze({
  ok: false,
  error: 'SESSION_CHANGED',
  message: 'La sesión cambió antes de completar la operación.',
  status: null
});

export class ProfileService {
  #adapter;
  #validClassIds;
  #listeners = new Set();
  #sessionVersion = 0;
  #state;

  constructor({
    adapter = createDisabledProfileAdapter(),
    validClassIds = DEFAULT_CLASS_IDS
  } = {}) {
    this.#adapter = adapter;
    this.#validClassIds = validClassIds;
    const mode = adapter.enabled
      ? (adapter.getSession()?.user ? 'authenticated' : 'guest')
      : 'disabled';
    this.#state = {
      mode,
      user: adapter.getSession()?.user ?? null,
      profile: null,
      latestQuizResult: null,
      preferences: null,
      error: null
    };
  }

  isAvailable() {
    return Boolean(this.#adapter.enabled);
  }

  getState() {
    return Object.freeze({
      mode: this.#state.mode,
      user: this.#state.user ? Object.freeze({ ...this.#state.user }) : null,
      profile: this.#state.profile ? Object.freeze({ ...this.#state.profile }) : null,
      latestQuizResult: this.#state.latestQuizResult ? Object.freeze({ ...this.#state.latestQuizResult }) : null,
      preferences: this.#state.preferences ? Object.freeze({ ...this.#state.preferences }) : null,
      error: this.#state.error ? Object.freeze({ ...this.#state.error }) : null
    });
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    listener(this.getState());
    return () => this.#listeners.delete(listener);
  }

  #update(patch) {
    this.#state = { ...this.#state, ...patch };
    const snapshot = this.getState();
    for (const listener of this.#listeners) {
      listener(snapshot);
    }
  }

  #clearPrivateState(mode, error = null) {
    this.#update({
      mode,
      user: null,
      profile: null,
      latestQuizResult: null,
      preferences: null,
      error
    });
  }

  #recordFailure(result, expectedVersion = this.#sessionVersion) {
    if (expectedVersion !== this.#sessionVersion || result?.error === 'SESSION_CHANGED') {
      return result?.error === 'SESSION_CHANGED' ? result : STALE_SESSION_RESULT;
    }
    const error = { error: result.error, message: result.message, status: result.status ?? null };
    if (result.error === 'UNAUTHENTICATED' && this.#state.mode === 'authenticated') {
      ++this.#sessionVersion;
      this.#adapter.clearSession?.();
      this.#clearPrivateState('guest', error);
    } else {
      this.#update({ error });
    }
    return result;
  }

  #isCurrent(version, userId = null) {
    if (version !== this.#sessionVersion) {
      return false;
    }
    if (userId !== null) {
      return this.#state.user?.id === userId && this.#adapter.getSession()?.user?.id === userId;
    }
    return true;
  }

  async signUp(credentials) {
    if (!this.#adapter.enabled) {
      return this.#recordFailure(await this.#adapter.signUp(credentials));
    }
    const version = ++this.#sessionVersion;
    const pending = this.#adapter.signUp(credentials);
    this.#clearPrivateState('guest', null);
    const result = await pending;
    if (version !== this.#sessionVersion) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    if (!result.value.requiresEmailConfirmation && result.value.user) {
      this.#update({
        mode: 'authenticated',
        user: result.value.user,
        profile: null,
        latestQuizResult: null,
        preferences: null,
        error: null
      });
      if (!this.#isCurrent(version, result.value.user.id)) return STALE_SESSION_RESULT;
      await this.loadAccountData();
      if (!this.#isCurrent(version, result.value.user.id)) return STALE_SESSION_RESULT;
    } else {
      this.#clearPrivateState('guest', null);
    }
    return result;
  }

  async signIn(credentials) {
    if (!this.#adapter.enabled) {
      return this.#recordFailure(await this.#adapter.signInWithPassword(credentials));
    }
    const version = ++this.#sessionVersion;
    const pending = this.#adapter.signInWithPassword(credentials);
    this.#clearPrivateState('guest', null);
    const result = await pending;
    if (version !== this.#sessionVersion) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    this.#update({
      mode: 'authenticated',
      user: result.value.user,
      profile: null,
      latestQuizResult: null,
      preferences: null,
      error: null
    });
    if (!this.#isCurrent(version, result.value.user.id)) return STALE_SESSION_RESULT;
    await this.loadAccountData();
    if (!this.#isCurrent(version, result.value.user.id)) return STALE_SESSION_RESULT;
    return result;
  }

  async signOut() {
    const version = ++this.#sessionVersion;
    const targetMode = this.#adapter.enabled ? 'guest' : 'disabled';
    const pending = this.#adapter.signOut();
    this.#clearPrivateState(targetMode, null);
    const result = await pending;
    if (version !== this.#sessionVersion) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      this.#clearPrivateState(targetMode, {
        error: result.error,
        message: result.message,
        status: result.status ?? null
      });
    }
    return result;
  }

  async loadAccountData() {
    if (!this.#adapter.enabled) {
      return { ok: true, value: this.getCharacterCreationSuggestion() };
    }
    const version = this.#sessionVersion;
    const session = this.#adapter.getSession();
    if (!session?.user?.id) {
      this.#clearPrivateState('guest', null);
      return { ok: true, value: this.getCharacterCreationSuggestion() };
    }
    const activeUserId = session.user.id;
    const [profileRes, quizRes, prefsRes] = await Promise.all([
      this.#adapter.getProfile(),
      this.#adapter.getLatestQuizResult(),
      this.#adapter.getCharacterPreferences()
    ]);
    if (!this.#isCurrent(version, activeUserId)) {
      return STALE_SESSION_RESULT;
    }
    const unauthorized = [profileRes, quizRes, prefsRes].find(res => res.error === 'UNAUTHENTICATED');
    if (unauthorized) return this.#recordFailure(unauthorized, version);
    const firstError = [profileRes, quizRes, prefsRes].find(res => !res.ok) ?? null;
    this.#update({
      mode: 'authenticated',
      user: session.user,
      profile: profileRes.ok ? profileRes.value : null,
      latestQuizResult: quizRes.ok ? quizRes.value : null,
      preferences: prefsRes.ok ? prefsRes.value : null,
      error: firstError ? { error: firstError.error, message: firstError.message, status: firstError.status ?? null } : null
    });
    if (firstError) {
      return firstError;
    }
    return {
      ok: true,
      value: {
        profile: this.#state.profile,
        latestQuizResult: this.#state.latestQuizResult,
        preferences: this.#state.preferences,
        suggestion: this.getCharacterCreationSuggestion()
      }
    };
  }

  async updateProfile(input) {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.updateProfile(input);
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    this.#update({ profile: result.value, error: null });
    return result;
  }

  async saveQuizResult(input) {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.saveQuizResult(input);
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    const latest = await this.#adapter.getLatestQuizResult();
    if (!this.#isCurrent(version, userId)) return STALE_SESSION_RESULT;
    if (latest.error === 'UNAUTHENTICATED') {
      this.#recordFailure(latest, version);
      return result;
    }
    this.#update({ latestQuizResult: latest.ok ? latest.value : null,
      error: latest.ok ? null : { error: latest.error, message: latest.message, status: latest.status ?? null } });
    return result;
  }

  async updateQuizResultPrivacy(quizResultId, visibility) {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.updateQuizResultPrivacy(quizResultId, visibility);
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    if (this.#state.latestQuizResult?.id === quizResultId) {
      this.#update({ latestQuizResult: result.value, error: null });
    } else {
      this.#update({ error: null });
    }
    return result;
  }

  async deleteQuizResult(quizResultId) {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.deleteQuizResult(quizResultId);
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    if (this.#state.latestQuizResult?.id === quizResultId) {
      const nextLatest = await this.#adapter.getLatestQuizResult();
      if (!this.#isCurrent(version, userId)) {
        return STALE_SESSION_RESULT;
      }
      if (nextLatest.error === 'UNAUTHENTICATED') {
        this.#recordFailure(nextLatest, version);
        return result;
      }
      this.#update({
        latestQuizResult: nextLatest.ok ? nextLatest.value : null,
        error: nextLatest.ok ? null : { error: nextLatest.error, message: nextLatest.message, status: nextLatest.status ?? null }
      });
    } else {
      this.#update({ error: null });
    }
    return result;
  }

  async saveCharacterPreferences(input) {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.saveCharacterPreferences(input);
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    const nextQuiz = result.value.shareNameConsent === false && this.#state.latestQuizResult?.visibility === 'community_name_only'
      ? { ...this.#state.latestQuizResult, visibility: 'private' }
      : this.#state.latestQuizResult;
    this.#update({ preferences: result.value, latestQuizResult: nextQuiz, error: null });
    return result;
  }

  async withdrawNameSharingConsent() {
    const version = this.#sessionVersion;
    const userId = this.#state.user?.id ?? null;
    const result = await this.#adapter.withdrawNameSharingConsent();
    if (!this.#isCurrent(version, userId)) {
      return STALE_SESSION_RESULT;
    }
    if (!result.ok) {
      return this.#recordFailure(result, version);
    }
    const nextQuiz = this.#state.latestQuizResult?.visibility === 'community_name_only'
      ? { ...this.#state.latestQuizResult, visibility: 'private' }
      : this.#state.latestQuizResult;
    this.#update({
      preferences: result.value ?? this.#state.preferences,
      latestQuizResult: nextQuiz,
      error: null
    });
    return result;
  }

  getCharacterCreationSuggestion() {
    return buildCharacterCreationSuggestion(
      {
        latestQuizResult: this.#state.latestQuizResult,
        preferences: this.#state.preferences
      },
      this.#validClassIds
    );
  }

  async listCommunityNames(options = {}) {
    const version = this.#sessionVersion;
    const result = await this.#adapter.listAuthorizedCommunityNames(options);
    if (!result.ok) {
      if (version === this.#sessionVersion) {
        this.#update({ error: { error: result.error, message: result.message, status: result.status ?? null } });
      }
      return result;
    }
    return result;
  }
}
