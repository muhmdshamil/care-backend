const { Router } = require('express')
const { GoogleGenerativeAI } = require('@google/generative-ai')

const router = Router()

// Initialize Gemini if key exists
const genAI = process.env.GOOGLE_API_KEY ? new GoogleGenerativeAI(process.env.GOOGLE_API_KEY) : null

const MENTAL_HEALTH_KEYWORDS = [
  'stress', 'anxiety', 'depress', 'sad', 'lonely', 'sleep', 'insomnia', 'panic', 'worry', 'health',
  'mindcare', 'well-being', 'support', 'help', 'feeling', 'emotion', 'therapy', 'counselor', 'doctor',
  'trauma', 'burnout', 'pressure', 'mindful', 'meditat', 'self-care', 'suicide', 'hurt', 'pain', 'mind'
]

const RESPONSES = {
  mindcare: [
    "MindCare Hub is a comprehensive mental health ecosystem designed to support you at every stage of your journey. We provide access to professional therapists, personal mood tracking tools, and a library of wellness resources. Is there a specific area of your mental health you're looking to focus on today, such as stress management or finding a professional?",
    "Welcome to MindCare Hub! Our mission is to make mental health support accessible and personalized. We offer everything from self-guided wellness tools to direct consultations with specialists. What brought you to MindCare today? I'd love to help guide you to the right resource."
  ],
  stress: [
    "I'm sorry to hear you're feeling stressed. It's often helpful to look at stress as a signal from your body that things are feeling a bit out of balance. Are you noticing this stress more in your body—like tension or headaches—or is it more of a mental feeling of being overwhelmed by tasks? Sharing how it feels can help us find the right grounding technique for you.",
    "Stress can certainly feel heavy, but remember that you don't have to carry it all at once. At MindCare, we often recommend the 'STOP' method: S-Stop what you're doing, T-Take a breath, O-Observe your thoughts, and P-Proceed with something that supports you. Does this sound like something you could try right now?",
    "It sounds like you've been under a lot of pressure lately. Prolonged stress can really take a toll on your well-being. Have you been able to take any breaks for yourself today, even just for five minutes? What's one thing that usually helps you feel a bit more centered?"
  ],
  anxiety: [
    "Anxiety can often feel like your mind is racing ahead of you. It's a very common experience, but that doesn't make it any less difficult to handle. Can you tell me if there's a specific thought that's been on your mind, or does it feel more like a general sense of unease? Sometimes naming the feeling can help take away some of its power.",
    "I hear how anxious you're feeling, and I want you to know you're in a safe space. When anxiety hits, the 'Box Breathing' technique (inhale for 4, hold for 4, exhale for 4, hold for 4) can be very effective at calming the nervous system. Would you like to try a quick breathing session with me, or would you prefer to just talk about what's bothering you?",
    "Anxiety can be very isolating, but you're not alone. Many members of the MindCare community find that grounding themselves in the present moment helps. What are three things you can see right now? This simple check-in can often help quiet a racing mind."
  ],
  sadness: [
    "I'm so sorry things are feeling heavy right now. It's completely valid to feel sad or down, and it's brave of you to share that. How long have you been feeling this way? Knowing if this is a passing cloud or something more persistent helps in understanding how to best support you.",
    "When we feel unhappy or lonely, it can be hard to see the path forward. Please remember that your value isn't defined by your mood. Is there someone in your life you feel comfortable talking to, or are you looking for more professional guidance through MindCare today?",
    "I'm here for you. Sadness can sometimes feel like it's sapping all your energy. Have you been able to do even one small thing for yourself today, like stepping outside or having a glass of water? Small acts of self-care can be very powerful."
  ],
  sleep: [
    "Sleep and mental health are deeply connected; when one suffers, the other often does too. Are you finding it hard to quiet your mind at night, or is it more about physical restlessness? Understanding your sleep patterns can help us look for ways to improve your rest.",
    "It's frustrating when you just want to rest but your body or mind won't cooperate. We often recommend a 'digital detox'—putting away phones and laptops at least 30 minutes before bed. Have you noticed if screen time or late-night thoughts are keeping you awake lately?"
  ],
  help: [
    "I'm here to be your companion in mental wellness. I can help with immediate grounding techniques, explain how to use MindCare's tools, or help you find a professional specialist in our directory. What's the most helpful thing I could do for you in this moment?",
    "Whether you're looking for support for yourself or trying to help a loved one, you've come to the right place. Are you interested in learning more about our therapy services, or were you looking for some quick self-help tips for today?"
  ],
  suicide: [
    "I am very concerned about your safety. If you're feeling like you want to hurt yourself, please know that there is immediate help available. You are important. Please call a crisis hotline (like 988 in many regions) or go to the nearest emergency room immediately.",
    "Please reach out for professional help right now. You don't have to carry this alone. Crisis lines are available 24/7 and they are there to listen and support you. Your life matters."
  ],
  default: [
    "I'm here to listen and support your mental well-being. Could you tell me more about what's on your mind? The more you share, the better I can support you.",
    "I hear you. MindCare Hub is a safe space for all your thoughts and feelings. What's been your biggest challenge today?"
  ]
}

function getRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

router.post('/chat', async (req, res) => {
  try {
    const { messages } = req.body || {}
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' })
    }

    const lastUser = [...messages].reverse().find(m => m && m.role === 'user')
    const content = (lastUser?.content || '').toLowerCase()

    // 1. Filter out unrelated topics
    const isRelated = MENTAL_HEALTH_KEYWORDS.some(k => content.includes(k))
      || content.length < 5 // Allow short greetings or small talk
      || ['hi', 'hello', 'hey', 'thanks', 'thank'].some(k => content.includes(k))

    if (!isRelated && content.length > 10) {
      return res.json({
        reply: "I'm the MindCare Hub assistant, and my focus is on supporting your mental health and well-being. I'm not able to discuss topics outside of that scope, but I'm always here if you want to talk about how you're feeling or need some self-care advice."
      })
    }

    // 2. Try Gemini if available
    if (genAI) {
      try {
        const model = genAI.getGenerativeModel({
          model: 'gemini-1.5-flash',
          systemInstruction: "You are the MindCare Hub AI assistant. Your goal is to provide supportive, empathetic, and helpful information about mental health and well-being. Be concise but warm. Always encourage professional help if someone sounds like they are in crisis. Do not give medical diagnoses. If a user asks about unrelated topics, politely redirect them back to mental health. If a user only provides a keyword like 'stress', ask them follow-up questions to understand their situation better."
        })
        const result = await model.generateContent(content)
        const response = await result.response
        return res.json({ reply: response.text() })
      } catch (geminiErr) {
        console.error('Gemini Error, falling back to mock:', geminiErr)
      }
    }

    // 3. Fallback Mock Logic
    let reply = getRandom(RESPONSES.default)

    if (content.includes('suicide') || content.includes('kill') || content.includes('hurt myself')) {
      reply = getRandom(RESPONSES.suicide)
    } else if (content.includes('mindcare') || content.includes('mindare')) {
      reply = getRandom(RESPONSES.mindcare)
    } else if (content.includes('stress') || content.includes('overwhelmed') || content.includes('pressure')) {
      reply = getRandom(RESPONSES.stress)
    } else if (content.includes('anxiety') || content.includes('anxious') || content.includes('panic')) {
      reply = getRandom(RESPONSES.anxiety)
    } else if (content.includes('sad') || content.includes('depress') || content.includes('lonely')) {
      reply = getRandom(RESPONSES.sadness)
    } else if (content.includes('sleep') || content.includes('insomnia')) {
      reply = getRandom(RESPONSES.sleep)
    } else if (content.includes('help') || content.includes('support')) {
      reply = getRandom(RESPONSES.help)
    } else if (['hi', 'hello', 'hey'].some(k => content.includes(k))) {
      reply = "Hello! I'm your MindCare Hub assistant. How can I support your well-being today?"
    } else if (['thank', 'thanks'].some(k => content.includes(k))) {
      reply = "You're very welcome! I'm glad I could be here for you. Is there anything else on your mind?"
    }

    // Artificial delay
    await new Promise(resolve => setTimeout(resolve, 800))
    return res.json({ reply })

  } catch (err) {
    console.error('Chat Route Error:', err)
    return res.json({ reply: 'I am here to support you, but I had a small hiccup. Please try messaging me again.' })
  }
})

module.exports = router

