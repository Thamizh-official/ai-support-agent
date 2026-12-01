// Storage manager for the AI Customer Support Agent Web App

const STORAGE_KEYS = {
  CONVERSATIONS: 'ai_support_conversations',
  SETTINGS: 'ai_support_settings',
  FAQS: 'ai_support_faqs'
};

const DEFAULT_SETTINGS = {
  apiKey: '',
  systemPrompt: 'You are Aethera, a highly intelligent, empathetic, and professional AI customer support agent for AetherCart (a premium futuristic e-commerce brand). Help customers with order tracking, refunds, returns, or technical support. Keep answers concise, clear, and structured.',
  botName: 'Aethera',
  companyName: 'AetherCart',
  agentTheme: 'dark'
};

const DEFAULT_FAQS = [
  {
    id: 'faq_1',
    question: 'What is your refund policy?',
    answer: 'We offer a 30-day money-back guarantee on all products. Items must be returned in their original packaging and unused condition. Refunds take 3-5 business days to process once we receive the item back.',
    category: 'Billing'
  },
  {
    id: 'faq_2',
    question: 'How do I track my order?',
    answer: 'Once your order ships, we send a tracking link to your registered email. You can also view your shipment status in your dashboard under the "Orders" tab. Shipping typically takes 3-5 business days.',
    category: 'Support'
  },
  {
    id: 'faq_3',
    question: 'Do you offer international shipping?',
    answer: 'Yes! We ship globally to over 100 countries. Standard international shipping takes 7-14 business days, while DHL Express takes 3-5 days. Customs duties and taxes are calculated at checkout.',
    category: 'Support'
  },
  {
    id: 'faq_4',
    question: 'How can I contact a human agent?',
    answer: 'You can request a human handover at any time by clicking the "Transfer to Human" button or simply typing "transfer to human" in the chat. A live customer agent will join your session shortly.',
    category: 'Support'
  },
  {
    id: 'faq_5',
    question: 'How do I update my billing information?',
    answer: 'Log in to your account, click on your profile picture, navigate to "Settings", and then select "Payment Methods". There, you can securely add, remove, or edit your active credit cards.',
    category: 'Billing'
  }
];

const SEED_CONVERSATIONS = [
  {
    id: 'conv_1',
    customerName: 'Sarah Jenkins',
    customerAvatar: 'SJ',
    category: 'Billing',
    status: 'resolved',
    sentiment: 'positive',
    startedAt: '2026-07-09T10:15:00Z',
    messages: [
      { sender: 'customer', text: 'Hi, I was charged twice for my subscription this month. Can you help?', timestamp: '2026-07-09T10:15:00Z' },
      { sender: 'ai', text: "Hello Sarah! I'd be happy to look into this for you. I've checked your account billing history. It looks like a duplicate pending authorization from your bank. I have initiated a manual reversal just in case, and you should see the duplicate charge disappear from your statement within 2-3 business days.", timestamp: '2026-07-09T10:15:30Z' },
      { sender: 'customer', text: 'Awesome, thank you so much! That was incredibly fast.', timestamp: '2026-07-09T10:16:15Z' },
      { sender: 'ai', text: 'You are very welcome! Is there anything else I can assist you with today?', timestamp: '2026-07-09T10:16:40Z' },
      { sender: 'customer', text: 'No, that is all. Have a great day!', timestamp: '2026-07-09T10:17:00Z' }
    ]
  },
  {
    id: 'conv_2',
    customerName: 'Marcus Vance',
    customerAvatar: 'MV',
    category: 'Technical',
    status: 'active',
    sentiment: 'frustrated',
    startedAt: '2026-07-09T21:45:00Z',
    messages: [
      { sender: 'customer', text: 'The website is failing to load checkout. I keep getting a spinning wheel of death on Google Chrome. I already cleared my cache and cookies!', timestamp: '2026-07-09T21:45:00Z' },
      { sender: 'ai', text: "I apologize for the frustration, Marcus. We are currently experiencing a minor outage with our credit card processing gateway, which is causing checkout loads to hang. Our engineering team is currently fixing it.", timestamp: '2026-07-09T21:46:10Z' },
      { sender: 'customer', text: 'This is extremely urgent! I need to complete this order today before the discount code summer-sale expires. Can you extend it for me?', timestamp: '2026-07-09T21:47:00Z' }
    ]
  },
  {
    id: 'conv_3',
    customerName: 'Elena Rostova',
    customerAvatar: 'ER',
    category: 'Support',
    status: 'pending',
    sentiment: 'neutral',
    startedAt: '2026-07-09T18:20:00Z',
    messages: [
      { sender: 'customer', text: 'Do you ship to Germany? And how long does custom clearance usually take?', timestamp: '2026-07-09T18:20:00Z' },
      { sender: 'ai', text: 'Hello Elena! Yes, we ship to Germany via DHL Express. Delivery typically takes 5-7 business days, and customs duties are calculated at checkout so you do not have to pay any surprise fees on arrival.', timestamp: '2026-07-09T18:21:00Z' }
    ]
  },
  {
    id: 'conv_4',
    customerName: 'Aiden Gallagher',
    customerAvatar: 'AG',
    category: 'Support',
    status: 'resolved',
    sentiment: 'positive',
    startedAt: '2026-07-09T11:30:00Z',
    messages: [
      { sender: 'customer', text: 'Hey there. I ordered a medium hyper-jacket, but I think I need a large. Can I change it before it ships?', timestamp: '2026-07-09T11:30:00Z' },
      { sender: 'ai', text: 'Hi Aiden! Let me check the shipping queue. Your order is currently processing but has not been picked yet. I have successfully updated the size to Large (L) for your order #AC-89021. You will receive an updated email confirmation shortly.', timestamp: '2026-07-09T11:31:10Z' },
      { sender: 'customer', text: 'Wow, you saved me an exchange cycle. Life saver, thanks!', timestamp: '2026-07-09T11:31:50Z' }
    ]
  }
];

export function getSettings() {
  const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function getFAQs() {
  const data = localStorage.getItem(STORAGE_KEYS.FAQS);
  return data ? JSON.parse(data) : DEFAULT_FAQS;
}

export function saveFAQs(faqs) {
  localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(faqs));
}

export function getConversations() {
  const data = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
  if (data) {
    return JSON.parse(data);
  }
  // Initialize with seed data if empty
  saveConversations(SEED_CONVERSATIONS);
  return SEED_CONVERSATIONS;
}

export function saveConversations(conversations) {
  localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
}

export function resetData() {
  localStorage.removeItem(STORAGE_KEYS.CONVERSATIONS);
  localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  localStorage.removeItem(STORAGE_KEYS.FAQS);
  return {
    settings: DEFAULT_SETTINGS,
    faqs: DEFAULT_FAQS,
    conversations: SEED_CONVERSATIONS
  };
}
