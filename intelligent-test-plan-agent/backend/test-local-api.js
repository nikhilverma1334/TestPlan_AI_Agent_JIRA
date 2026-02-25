const axios = require('axios');

async function testApi() {
    console.log('--- Testing API Handshakes ---');

    try {
        const health = await axios.get('http://localhost:3001/api/health');
        console.log('✅ Health check:', health.data.status);

        const settings = await axios.get('http://localhost:3001/api/settings');
        console.log('✅ Settings API responding');

        const recent = await axios.get('http://localhost:3001/api/jira/recent');
        console.log('✅ JIRA API responding (recent tickets)');

        console.log('\n--- Link Phase: Local Handshakes Verified ---');
        console.log('Note: External handshakes (JIRA, Groq, Ollama) will fail until credentials are provided.');
    } catch (err) {
        console.error('❌ API Error:', err.message);
        process.exit(1);
    }
}

testApi();
