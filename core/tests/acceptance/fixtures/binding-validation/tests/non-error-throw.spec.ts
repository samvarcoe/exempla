import { feature } from '#exempla';

// A Mocha worker hands a load-time throw back as an Error rebuilt from the value's own properties.
// So a bare string would arrive with no text, while this value's message arrives in either mode.
feature('non-error-throw', () => {
    throw { message: 'non-error value' };
});
