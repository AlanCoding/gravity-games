import { renderGame } from './ui/game';
/** Keep the existing route entry point stable while replacing the explorer. */
export function renderMassPayoffStub(container:HTMLElement):void { void renderGame(container); }
