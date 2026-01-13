require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.log('No API KEY found');
        return;
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const models = ['gemini-1.5-flash', 'gemini-pro'];

    for (const modelName of models) {
        console.log(`\nTrying ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent('Hi');
            const text = (await result.response).text();
            console.log(`SUCCESS with ${modelName}:`, text);
            return;
        } catch (e) {
            console.log(`FAILED with ${modelName}:`, e.message);
        }
    }
    console.log('\nAll models failed.');
}

testGemini();
