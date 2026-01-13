(async () => {
    try {
        const response = await fetch('http://localhost:4000/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: [{ role: 'user', content: 'Hello' }] })
        });
        console.log('Status:', response.status);
        const text = await response.text();
        console.log('Raw body:', text);
        try {
            const data = JSON.parse(text);
            console.log('Response JSON:', data);
        } catch (e) {
            console.log('Could not parse JSON body');
        }
    } catch (err) {
        console.error('Error:', err);
    }
})();
