// Servicio desacoplado de estado de cuenta, perfil, resultados del test y preferencias.
// El juego individual y el modo invitado funcionan intactos cuando el adaptador está deshabilitado.
import { DEFAULT_CLASS_IDS } from './profile-validation.mjs';
import { buildCharacterCreationSuggestion } from './profile-contracts.mjs';
import { createDisabledProfileAdapter } from './supabase-profile-adapter.mjs';

export class ProfileService {
  #adapter;
  #validClassIds;
  #listeners = new Set();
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

  #recordFailure(result) {
    const error = { error: result.error, message: result.message, status: result.status ?? null };
    this.#update({ error });
    return result;
  }

  async signUp(credentials) {
    if (!this.#adapter.enabled) {
      return this.#recordFailure(await this.#adapter.signUp(credentials));
    }
    const result = await this.#adapter.signUp(credentials);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    if (!result.value.requiresEmailConfirmation && result.value.user) {
      this.#update({ mode: 'authenticated', user: result.value.user, error: null });
      await this.loadAccountData();
    } else {
      this.#update({ mode: 'guest', user: null, error: null });
    }
    return result;
  }

  async signIn(credentials) {
    if (!this.#adapter.enabled) {
      return this.#recordFailure(await this.#adapter.signInWithPassword(credentials));
    }
    const result = await this.#adapter.signInWithPassword(credentials);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    this.#update({
      mode: 'authenticated',
      user: result.value.user,
      error: null
    });
    await this.loadAccountData();
    return result;
  }

  async signOut() {
    const result = await this.#adapter.signOut();
    this.#update({
      mode: this.#adapter.enabled ? 'guest' : 'disabled',
      user: null,
      profile: null,
      latestQuizResult: null,
      preferences: null,
      error: result.ok ? null : { error: result.error, message: result.message, status: result.status ?? null }
    });
    return result;
  }

  async loadAccountData() {
    if (!this.#adapter.enabled) {
      return { ok: true, value: this.getCharacterCreationSuggestion() };
    }
    const session = this.#adapter.getSession();
    if (!session?.user) {
      this.#update({
        mode: 'guest',
        user: null,
        profile: null,
        latestQuizResult: null,
        preferences: null,
        error: null
      });
      return { ok: true, value: this.getCharacterCreationSuggestion() };
    }
    const [profileRes, quizRes, prefsRes] = await Promise.all([
      this.#adapter.getProfile(),
      this.#adapter.getLatestQuizResult(),
      this.#adapter.getCharacterPreferences()
    ]);
    const firstError = [profileRes, quizRes, prefsRes].find(res => !res.ok) ?? null;
    this.#update({
      mode: 'authenticated',
      user: session.user,
      profile: profileRes.ok ? profileRes.value : this.#state.profile,
      latestQuizResult: quizRes.ok ? quizRes.value : this.#state.latestQuizResult,
      preferences: prefsRes.ok ? prefsRes.value : this.#state.preferences,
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
    const result = await this.#adapter.updateProfile(input);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    this.#update({ profile: result.value, error: null });
    return result;
  }

  async saveQuizResult(input) {
    const result = await this.#adapter.saveQuizResult(input);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    this.#update({ latestQuizResult: result.value, error: null });
    return result;
  }

  async updateQuizResultPrivacy(quizResultId, visibility) {
    const result = await this.#adapter.updateQuizResultPrivacy(quizResultId, visibility);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    if (this.#state.latestQuizResult?.id === quizResultId) {
      this.#update({ latestQuizResult: result.value, error: null });
    } else {
      this.#update({ error: null });
    }
    return result;
  }

  async saveCharacterPreferences(input) {
    const result = await this.#adapter.saveCharacterPreferences(input);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    this.#update({ preferences: result.value, error: null });
    return result;
  }

  async withdrawNameSharingConsent() {
    const result = await this.#adapter.withdrawNameSharingConsent();
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    this.#update({ preferences: result.value, error: null });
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
    const result = await this.#adapter.listAuthorizedCommunityNames(options);
    if (!result.ok) {
      return this.#recordFailure(result);
    }
    return result;
  }
}
