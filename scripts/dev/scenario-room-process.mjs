import { prepareScenarioRoom } from './scenario-room.mjs';

// Proceso privado del lanzador Python; credenciales efímeras solo por la tubería
// entre procesos. Nunca se almacenan en archivos ni se imprimen en la interfaz.
try {
  if (process.stdin.isTTY || process.stdout.isTTY) throw new Error('Utiliza open-scenario.py sala-4 para abrir la sala privada.');
  const room = await prepareScenarioRoom(process.argv[2]);
  const stop = async () => {
    await room.close();
    process.exit(0);
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  process.stdin.resume();
  process.stdin.once('end', stop);
  process.stdout.write(JSON.stringify(room.records) + '\n');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
