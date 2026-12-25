
require('./config/env.js');

const transporter = require('./config/mailer.js');

async function testEmail() {
    try {
        await transporter.verify();

        console.log('Email server connection successful!');
    } catch (error) {
        console.error('Email server connection failed:', error.message);
    }
}

testEmail();
