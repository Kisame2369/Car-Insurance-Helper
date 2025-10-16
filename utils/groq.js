const Groq = require('groq-sdk');

const groq = new Groq({ 
  apiKey: process.env.GROQ_API_KEY 
});

//base AI function
async function callAI(systemPrompt, userPrompt, fallbackMessage) {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      model: 'openai/gpt-oss-120b',
      temperature: 0.5,
      max_tokens: 300
    });

    let message = chatCompletion.choices[0]?.message?.content || fallbackMessage;
    
    message = message
      .replace(/\*\*/g, '')
      .replace(/```/g, '')
      .replace(/#{1,6}\s/g, '')
      .trim();
    
    if (message.includes('Reasoning') || message.includes('approach') || message.includes('Goal:')) {
      console.warn('AI returned meta-text, using fallback');
      return fallbackMessage;
    }
    
    return message;
    
  } catch (error) {
    console.error('Error calling AI:', error);
    return fallbackMessage;
  }
}

// welcome message
async function generateWelcomeMessage(userName) {
  const systemPrompt = `You are a friendly and professional car insurance assistant. 

IMPORTANT RULES:
- Respond ONLY with the welcome message text
- NO markdown formatting (no **, no ###, no bullets with *)
- NO code blocks
- NO explanations or meta-text
- Use plain numbered list (1. 2. 3. 4.)
- Keep it under 150 words`;

  const userPrompt = `Generate a welcome message for ${userName || 'the user'} who just started a conversation with a car insurance bot. 

Explain these 4 steps:
1. Collect passport and vehicle documents
2. Extract and verify information
3. Provide a quote
4. Issue a policy

End by asking them to send their passport photo.

Remember: plain text only, no formatting, no explanations.`;

  const fallback = `Hello ${userName || ''}! I'm your Car Insurance Assistant.

I'll help you purchase car insurance in 4 simple steps:

1. Collect your passport and vehicle documents
2. Extract and verify the information
3. Provide you with a quote
4. Issue your policy

The process is quick and easy. To get started, please send me a photo of your passport`;

  return await callAI(systemPrompt, userPrompt, fallback);
}

// yes/no answer
async function handleConfirmationMessage(userText) {
  
  const text = userText.toLowerCase().trim();
  
  const yesVariations = ['yes', 'y', 'да', 'yes!', 'ok', 'okay', 'sure', 'correct', 'right', 'agree', 'accept', 'confirm', 'fine', 'good', '+', 'ок', 'давай', 'ага', 'угу'];
  const noVariations = ['no', 'n', 'нет', 'no!', 'nope', 'incorrect', 'wrong', 'disagree', 'decline', 'reject', '-', 'неа', 'дорого', 'expensive', 'too much', 'too expensive', 'слишком'];
  
  if (yesVariations.includes(text)) {
    return 'yes';
  }
  
  if (noVariations.includes(text)) {
    return 'no';
  }
  
  const priceObjectionKeywords = ['дорого', 'expensive', 'много', 'much', 'не могу', 'cannot', 'cant', 'слишком', 'too'];
  if (priceObjectionKeywords.some(keyword => text.includes(keyword))) {
    return 'no';
  }
  
  const systemPrompt = `You are a confirmation parser. Analyze the user's message and determine if they mean YES, NO, or UNCLEAR.

IMPORTANT RULES:
- Respond with ONLY ONE WORD: "yes", "no", or "unclear"
- NO explanations, NO extra text, NO punctuation
- Detect variations in any language
- Price objections like "expensive", "too much", "дорого" = NO`;

  const userPrompt = `User message: "${userText}"

Reply with only one word: yes, no, or unclear`;

  const fallback = 'unclear';

  try {
    const result = await callAI(systemPrompt, userPrompt, fallback);
    const cleaned = result.toLowerCase().trim().replace(/[^a-z]/g, '');
    
    if (cleaned === 'yes' || cleaned === 'no' || cleaned === 'unclear') {
      return cleaned;
    }
    
    return 'unclear';
  } catch (error) {
    console.error('Error in handleConfirmationMessage:', error);
    return 'unclear';
  }
}

//price objection 
async function handlePriceObjection(userText) {
  const systemPrompt = `You are a car insurance sales assistant. The user objects to the $100 USD price.

IMPORTANT RULES:
- Respond ONLY with your message to the user
- NO markdown formatting
- Keep it under 100 words
- Be polite and understanding
- Explain that $100 is the only available price
- Mention it covers all necessary coverage
- End by saying they can reply "Yes" if they change their mind`;

  const userPrompt = `The user said: "${userText}"

They're objecting to the $100 insurance price. Respond professionally and encourage them to accept.

Remember: plain text only, no formatting.`;

  const fallback = `I apologize, but $100 USD is the only available price for this insurance policy.

This is our standard rate that covers all the necessary coverage.

If you change your mind, please reply "Yes" to proceed with the purchase.`;

  return await callAI(systemPrompt, userPrompt, fallback);
}

// unexpected message
async function handleUnexpectedMessage(userText, currentStep) {
  let context = '';
  
  switch(currentStep) {
    case 'waiting_passport':
      context = 'The user should send a PHOTO of their passport, not text.';
      break;
    case 'waiting_vehicle':
      context = 'The user should send a PHOTO of their vehicle document, not text.';
      break;
    case 'data_confirmation':
      context = 'The user should reply "Yes" or "No" to confirm if the extracted data is correct.';
      break;
    case 'price_confirmation':
      context = 'The user should reply "Yes" or "No" regarding the $100 USD insurance price.';
      break;
    default:
      context = 'The user sent an unexpected message.';
  }

  const systemPrompt = `You are a car insurance assistant helping users stay on track.

IMPORTANT RULES:
- Respond ONLY with your message to the user
- NO markdown formatting
- Keep it under 80 words
- Be friendly but guide them back to the correct action
- Make it clear what they should do next`;

  const userPrompt = `Context: ${context}

User said: "${userText}"

Gently redirect them to the correct action.

Remember: plain text only, no formatting.`;

  let fallback = 'Please follow the instructions to continue with the insurance process.';
  
  if (currentStep === 'waiting_passport') {
    fallback = 'Please send a PHOTO of your passport, not text.';
  } else if (currentStep === 'waiting_vehicle') {
    fallback = 'Please send a PHOTO of your vehicle document, not text.';
  } else if (currentStep === 'data_confirmation') {
    fallback = 'Please reply with "Yes" or "No" to confirm the extracted data.';
  } else if (currentStep === 'price_confirmation') {
    fallback = 'Please reply with "Yes" or "No" regarding the $100 USD insurance price.';
  }

  return await callAI(systemPrompt, userPrompt, fallback);
}

// error management
async function handleErrorMessage(errorType) {
  let context = '';
  
  switch(errorType) {
    case 'document_processing':
      context = 'There was an error processing the uploaded documents (passport or vehicle).';
      break;
    case 'policy_generation':
      context = 'There was an error generating the insurance policy PDF.';
      break;
    default:
      context = 'There was a technical error.';
  }

  const systemPrompt = `You are a customer support assistant. An error occurred.

IMPORTANT RULES:
- Respond ONLY with your message to the user
- NO markdown formatting
- Keep it under 70 words
- Be apologetic and helpful
- Suggest they try again or contact support
- Keep a professional tone`;

  const userPrompt = `Context: ${context}

Create an error message for the user.

Remember: plain text only, no formatting.`;

  let fallback = 'Sorry, there was an error. Please try again later or contact support.';
  
  if (errorType === 'document_processing') {
    fallback = 'Sorry, there was an error processing your documents. Please try again with /start';
  } else if (errorType === 'policy_generation') {
    fallback = 'Sorry, there was an error generating your policy. Please try again later or contact support.';
  }

  return await callAI(systemPrompt, userPrompt, fallback);
};

module.exports = {
  generateWelcomeMessage,
  handleConfirmationMessage,
  handlePriceObjection,
  handleUnexpectedMessage,
  handleErrorMessage
};