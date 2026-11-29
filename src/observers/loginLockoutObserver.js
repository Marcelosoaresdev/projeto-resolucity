import eventBus from '../utils/eventBus.js';
import { sendLoginSecurityAlert } from '../utils/emailService.js';

let initialized = false;

function registerLoginLockoutObserver() {
    if (initialized) {
        return;
    }

    initialized = true;

    eventBus.subscribe('auth:login-locked', async ({ email, nome, durationMinutes }) => {
        if (!email || !nome || !durationMinutes) {
            return;
        }

        try {
            await sendLoginSecurityAlert(email, nome, durationMinutes);
        } catch (error) {
            console.error('Erro ao enviar alerta de segurança de login:', error?.message || error);
        }
    });
}

registerLoginLockoutObserver();

export default registerLoginLockoutObserver;
