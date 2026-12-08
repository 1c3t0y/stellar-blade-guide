// Integración con Claude: botón "Llevar a Claude" (todas las versiones) y panel del asistente
// (solo cuando corre como artifact con la capacidad `sample`). Se completa en la fase 3.
import { toast } from '../lib/dom.js';

export function initClaude() {
  const btn = document.getElementById('btn-llevar');
  btn?.addEventListener('click', () => toast('Esta función llega en la siguiente fase.'));
}
