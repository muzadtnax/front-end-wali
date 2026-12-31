(() => {
    const isRupiahInput = (target) => (
        target instanceof HTMLInputElement && target.hasAttribute('data-rupiah')
    );

    const isNumericInput = (target) => (
        target instanceof HTMLInputElement
        && !isRupiahInput(target)
        && (target.hasAttribute('data-numeric') || target.getAttribute('inputmode') === 'numeric')
    );

    function sanitizeDigits(input) {
        const original = input.value;
        const digits = original.replace(/\D/g, '');
        if (digits === original) return;

        const start = input.selectionStart ?? original.length;
        const caret = original.slice(0, start).replace(/\D/g, '').length;
        input.value = digits;

        try {
            input.setSelectionRange(caret, caret);
        } catch {
            // Some input types (e.g. number) do not support selection ranges.
        }
    }

    function sanitizeRupiah(input) {
        const original = input.value;
        const caret = input.selectionStart ?? original.length;
        const digitsBeforeCaret = original.slice(0, caret).replace(/\D/g, '').length;
        const rawDigits = original.replace(/\D/g, '');
        const digits = rawDigits.replace(/^0+(?=\d)/, '');
        const strippedLeadingZeros = rawDigits.length - digits.length;
        const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

        if (formatted === original) return;

        input.value = formatted;

        const targetDigits = Math.max(
            0,
            Math.min(digits.length, digitsBeforeCaret - strippedLeadingZeros),
        );
        let position = 0;
        let seen = 0;
        while (position < formatted.length && seen < targetDigits) {
            if (/\d/.test(formatted[position])) seen += 1;
            position += 1;
        }

        try {
            input.setSelectionRange(position, position);
        } catch {
            // Ignore inputs that do not support selection ranges.
        }
    }

    document.addEventListener('beforeinput', (event) => {
        if (!isRupiahInput(event.target) && !isNumericInput(event.target)) return;
        if (event.inputType && event.inputType.startsWith('delete')) return;
        if (event.data && /\D/.test(event.data)) event.preventDefault();
    });

    document.addEventListener('input', (event) => {
        if (isRupiahInput(event.target)) {
            sanitizeRupiah(event.target);
        } else if (isNumericInput(event.target)) {
            sanitizeDigits(event.target);
        }
    });
})();
