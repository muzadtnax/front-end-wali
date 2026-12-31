const loginForm = document.querySelector('#login-form');
const loginFootnote = document.querySelector('#login-footnote');
const registerLink = document.querySelector('#register-link');
const loginLink = document.querySelector('#login-link');
const registerForm = document.querySelector('#register-form');
const registerMessage = document.querySelector('#register-message');
const registerSubmit = document.querySelector('#register-submit');
const registerNext = document.querySelector('#register-next');
const registerBack = document.querySelector('#register-back');
const registerStepLabel = document.querySelector('#register-step-label');
const stepElements = Array.from(document.querySelectorAll('.reg-step'));
const stepDots = Array.from(document.querySelectorAll('[data-step-dot]'));

const stepTitles = {
    1: 'Langkah 1 dari 3 — Data akun',
    2: 'Langkah 2 dari 3 — Kontak & alamat',
    3: 'Langkah 3 dari 3 — Data bank',
};

let currentStep = 1;

function showStep(step) {
    currentStep = step;
    stepElements.forEach((element) => {
        element.hidden = Number(element.dataset.step) !== step;
    });
    stepDots.forEach((dot) => {
        const dotStep = Number(dot.dataset.stepDot);
        dot.classList.toggle('is-active', dotStep === step);
        dot.classList.toggle('is-done', dotStep < step);
    });
    registerStepLabel.textContent = stepTitles[step];
    registerBack.hidden = step === 1;
    registerNext.hidden = step === 3;
    registerSubmit.hidden = step !== 3;
    registerMessage.textContent = '';
}

function validateStep(step) {
    if (step === 1) {
        const name = document.querySelector('#reg-name');
        const email = document.querySelector('#reg-email');
        const password = document.querySelector('#reg-password');
        const confirm = document.querySelector('#reg-password-confirm');

        for (const input of [name, email, password, confirm]) {
            if (!input.checkValidity()) {
                input.reportValidity();
                return false;
            }
        }

        if (password.value !== confirm.value) {
            registerMessage.textContent = 'Konfirmasi kata sandi tidak cocok.';
            confirm.focus();
            return false;
        }
    } else {
        const stepElement = stepElements.find((element) => Number(element.dataset.step) === step);
        const inputs = stepElement.querySelectorAll('input, textarea');
        for (const input of inputs) {
            if (!input.checkValidity()) {
                input.reportValidity();
                return false;
            }
        }
    }

    return true;
}

function openRegister() {
    loginForm.hidden = true;
    loginFootnote.hidden = true;
    registerForm.hidden = false;
    showStep(1);
}

function openLogin() {
    registerForm.hidden = true;
    loginForm.hidden = false;
    loginFootnote.hidden = false;
    registerForm.reset();
    showStep(1);
}

registerLink?.addEventListener('click', (event) => {
    event.preventDefault();
    openRegister();
});

loginLink?.addEventListener('click', (event) => {
    event.preventDefault();
    openLogin();
});

registerNext?.addEventListener('click', () => {
    if (validateStep(currentStep)) goToNextStep();
});

function goToNextStep() {
    if (currentStep < 3) showStep(currentStep + 1);
}

registerBack?.addEventListener('click', () => {
    if (currentStep > 1) showStep(currentStep - 1);
});

registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (currentStep < 3) {
        if (validateStep(currentStep)) goToNextStep();
        return;
    }

    for (let step = 1; step <= 3; step += 1) {
        if (!validateStep(step)) {
            showStep(step);
            validateStep(step);
            return;
        }
    }

    const payload = {
        name: document.querySelector('#reg-name').value.trim(),
        email: document.querySelector('#reg-email').value.trim(),
        password: document.querySelector('#reg-password').value,
        password_confirmation: document.querySelector('#reg-password-confirm').value,
        nama_wali: document.querySelector('#reg-name').value.trim(),
        no_hp: document.querySelector('#reg-phone').value.trim(),
        alamat: document.querySelector('#reg-address').value.trim(),
        nama_bank: document.querySelector('#reg-bank').value.trim(),
        no_rekening: document.querySelector('#reg-account-number').value.trim(),
        atas_nama_rekening: document.querySelector('#reg-account-name').value.trim(),
    };

    registerMessage.textContent = '';
    registerSubmit.disabled = true;
    registerSubmit.textContent = 'Mendaftar...';

    try {
        await window.WaliApi.register(payload);
        window.location.replace('./index.html');
    } catch (error) {
        registerMessage.textContent =
            error instanceof Error ? error.message : 'Tidak dapat mendaftar. Silakan coba lagi.';
    } finally {
        registerSubmit.disabled = false;
        registerSubmit.textContent = 'Daftar';
    }
});

loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = document.querySelector('#login-submit');
    const message = document.querySelector('#login-message');
    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '').trim();

    message.textContent = '';
    submitButton.disabled = true;
    submitButton.textContent = 'Memeriksa...';

    try {
        await window.WaliApi.login(email, password);
        const user = await window.WaliApi.currentUser();
        if (user.role !== 'wali') {
            throw new Error('Akun ini bukan akun wali santri.');
        }

        window.location.replace('./index.html');
    } catch (error) {
        window.WaliApi.clearSession();
        message.textContent =
            error instanceof Error ? error.message : 'Tidak dapat masuk. Silakan coba lagi.';
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Masuk';
    }
});
