# Tutorial interactivo

En el menú principal, abre **Tutorial** para consultar los conceptos básicos y
las siete clases. Selecciona **Activar tutorial interactivo** para ver las
indicaciones en el juego; también puedes empezar con **Ayuda** en el creador,
en Cazal o en combate.

- **Siguiente** o **Entendido** marca el consejo como visto.
- **Minimizar** deja el botón **Ayuda** para seguir cuando quieras. **Omitir
  tutorial** desactiva los consejos sin borrar lo ya visto.
- **Ayuda** reanuda los consejos pendientes o permite repasar los de la
  pantalla actual. **Reiniciar pasos**, en el menú Tutorial, reinicia todos.

Las tarjetas resaltan controles sin bloquear el juego. En la oficina, los
consejos acompañan el encargo de Alveric; en la calle aparecen indicaciones
adicionales al acercarse a comerciantes y contenedores. En combate, las
mecánicas específicas se ofrecen solo durante el turno del héroe propio. La
gestión de personajes y el informe de victoria explican las mejoras y el botín.

## Implementación y verificación

`js/tutorial/lessons.mjs` selecciona los consejos y obtiene el texto de clase
de los catálogos existentes. `view.mjs` dibuja las tarjetas y `progress.mjs`
guarda la preferencia y los pasos vistos (incluidos los IDs `class:…`) en
`tq:tutorial`. La clave pertenece al perfil local del navegador, no a una
partida o una sala; el servidor no lee ni recibe estos datos. Si falla el
almacenamiento, la interfaz lo indica y conserva los cambios en memoria.

Ejecuta `node --test tests/unit/tutorial-*.test.mjs` y
`python3 tests/e2e/tutorial.py`. Para guardar capturas, define
`TQ_TUTORIAL_SCREENSHOTS` con una carpeta fuera del repositorio.
El recorrido habitual de `tests/e2e/multiplayer.py` comprueba que la ayuda de
un cliente no activa la de los demás.
