require('dotenv').config();
const apiKey = process.env.GOOGLE_API_KEY;

async function checkRaw() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (data.models) {
            data.models.forEach(m => {
                if (m.name.includes('gemini')) {
                    console.log(m.name);
                }
            });
        } else {
            console.log('Error:', data);
        }
    } catch (e) {
        console.error('Fetch Error:', e);
    }
}

checkRaw();
