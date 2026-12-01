import { getSettings, saveSettings, getFAQs, saveFAQs, getConversations, saveConversations, resetData } from './storage.js';
import { generateAIResponse, analyzeSentiment, getLatestDebugInfo, generateAIFAQs } from './ai-engine.js';

// Global variables for active sessions
let activeWidgetConvId = 'widget_conv';
let selectedAdminConvId = null;
let volumeChartInstance = null;
let categoryChartInstance = null;
let isTyping = false;

// DOM elements
const elCustomerView = document.getElementById('view-customer');
const elAdminView = document.getElementById('view-admin');
const btnToggleCustomer = document.getElementById('btn-toggle-customer');
const btnToggleAdmin = document.getElementById('btn-toggle-admin');
const btnThemeToggle = document.getElementById('btn-theme-toggle');

// Customer widget elements
const chatTrigger = document.getElementById('chat-trigger');
const chatWidgetBox = document.getElementById('chat-widget-box');
const btnCloseChat = document.getElementById('btn-close-chat');
const chatMessagesContainer = document.getElementById('chat-messages-container');
const chatUserInput = document.getElementById('chat-user-input');
const btnChatSend = document.getElementById('btn-chat-send');
const btnChatReset = document.getElementById('btn-chat-reset');
const widgetNotificationDot = document.getElementById('widget-notification-dot');
const widgetBotName = document.getElementById('widget-bot-name');
const widgetBotAvatar = document.getElementById('widget-bot-avatar');
const quickRepliesContainer = document.getElementById('quick-replies');

// V2 Client attachment mocks
const btnChatAttach = document.getElementById('btn-chat-attach');
const chatFileInput = document.getElementById('chat-file-input');

// Admin panel navigation
const sidebarNavItems = document.querySelectorAll('.sidebar-nav-item');
const adminTabPanels = document.querySelectorAll('.admin-tab-panel');

// Admin panel dashboard metrics
const metricTotalConv = document.getElementById('metric-total-conv');
const metricCsat = document.getElementById('metric-csat');
const metricActiveConv = document.getElementById('metric-active-conv');
const metricResolution = document.getElementById('metric-resolution');

// Admin live chats console
const queueSearch = document.getElementById('queue-search');
const chatQueueList = document.getElementById('chat-queue-list');
const activeChatUsername = document.getElementById('active-chat-username');
const activeChatMeta = document.getElementById('active-chat-meta');
const activeChatActions = document.getElementById('active-chat-actions');
const workspaceMessagesScroll = document.getElementById('workspace-messages-scroll');
const adminChatInputArea = document.getElementById('admin-chat-input-area');
const adminChatTextInput = document.getElementById('admin-chat-text-input');
const btnAdminChatSend = document.getElementById('btn-admin-chat-send');
const btnAdminCloseTicket = document.getElementById('btn-admin-close-ticket');
const btnAdminTakeover = document.getElementById('btn-admin-takeover');

// V2 Canned Response Tray
const cannedResponsesTray = document.getElementById('canned-responses-tray');

// Customer profile details
const customerProfileSidebar = document.getElementById('customer-profile-sidebar');
const profileAvatar = document.getElementById('profile-avatar');
const profileName = document.getElementById('profile-name');
const profileSentimentLabel = document.getElementById('profile-sentiment-label');
const profileCategory = document.getElementById('profile-category');
const profileTicketId = document.getElementById('profile-ticket-id');
const profileStartedAt = document.getElementById('profile-started-at');

// FAQs elements
const btnOpenAddFaqModal = document.getElementById('btn-open-add-faq-modal');
const btnCloseFaqModal = document.getElementById('btn-close-faq-modal');
const addFaqModal = document.getElementById('add-faq-modal');
const btnCancelFaq = document.getElementById('btn-cancel-faq');
const btnSubmitFaq = document.getElementById('btn-submit-faq');
const faqsSearch = document.getElementById('faqs-search');
const faqCardsList = document.getElementById('faq-cards-list');
const btnGenerateAIFAQs = document.getElementById('btn-generate-ai-faqs');

// Settings elements
const settingsBotName = document.getElementById('settings-bot-name');
const settingsCompanyName = document.getElementById('settings-company-name');
const settingsSystemPrompt = document.getElementById('settings-system-prompt');
const settingsApiKey = document.getElementById('settings-api-key');
const btnSaveSettings = document.getElementById('btn-save-settings');
const btnToggleApiVisibility = document.getElementById('btn-toggle-api-visibility');
const btnFactoryReset = document.getElementById('btn-factory-reset');

// V2 Diagnostics Debug display elements
const debugPrompt = document.getElementById('debug-prompt');
const debugConfidence = document.getElementById('debug-confidence');
const debugTokens = document.getElementById('debug-tokens');
const debugTimestamp = document.getElementById('debug-timestamp');
const debugRawJson = document.getElementById('debug-raw-json');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSettings();
  initCustomerChat();
  initAdminDashboard();
  initFAQs();
  initCannedResponses();
  lucide.createIcons();
});

// ================= V2 Audio Chime Helper =================

function playChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'sine';
    // Classic high-low double support chime sound
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.12); // A5
    
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.45);
  } catch (err) {
    console.warn('Audio chime synthesize skipped (needs user interaction/gesture):', err);
  }
}

// ================= V2 Toast Alerts Helper =================

function showNotificationToast(title, desc) {
  // Check if container exists, create if not
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const card = document.createElement('div');
  card.className = 'toast-card';
  card.innerHTML = `
    <i data-lucide="bell-ring" style="color: var(--danger); width: 22px; height: 22px; flex-shrink: 0;"></i>
    <div class="toast-content">
      <h5>${title}</h5>
      <p>${desc}</p>
    </div>
  `;

  container.appendChild(card);
  lucide.createIcons();
  
  // Play support buzzer chime
  playChime();

  // Slide out and remove toast card
  setTimeout(() => {
    card.classList.add('fade-out');
    setTimeout(() => card.remove(), 400);
  }, 4500);
}

// ================= Theme & Navigation =================

function initTheme() {
  const settings = getSettings();
  document.documentElement.setAttribute('data-theme', settings.agentTheme);
  updateThemeIcon(settings.agentTheme);

  btnThemeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    updateThemeIcon(newTheme);
    
    const settings = getSettings();
    settings.agentTheme = newTheme;
    saveSettings(settings);
    
    // Redraw charts with adapted grid colors
    if (elAdminView.classList.contains('active')) {
      renderCharts();
    }
  });
}

function updateThemeIcon(theme) {
  const sunIcon = btnThemeToggle.querySelector('.sun-icon');
  const moonIcon = btnThemeToggle.querySelector('.moon-icon');
  if (theme === 'light') {
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  } else {
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  }
}

// Toggle between Customer View and Admin View
btnToggleCustomer.addEventListener('click', () => {
  btnToggleCustomer.classList.add('active');
  btnToggleAdmin.classList.remove('active');
  elCustomerView.classList.add('active');
  elAdminView.classList.remove('active');
  renderCustomerMessages();
});

btnToggleAdmin.addEventListener('click', () => {
  btnToggleAdmin.classList.add('active');
  btnToggleCustomer.classList.remove('active');
  elAdminView.classList.add('active');
  elCustomerView.classList.remove('active');
  
  // Refresh admin console
  refreshAdminUI();
});

// Admin side menu tab toggles
sidebarNavItems.forEach(item => {
  item.addEventListener('click', () => {
    sidebarNavItems.forEach(i => i.classList.remove('active'));
    adminTabPanels.forEach(p => p.classList.remove('active'));
    
    item.classList.add('active');
    const tabId = item.getAttribute('data-tab');
    document.getElementById(tabId).classList.add('active');
    
    if (tabId === 'tab-dashboard') {
      renderCharts();
    } else if (tabId === 'tab-live-chats') {
      renderAdminQueue();
    } else if (tabId === 'tab-faqs') {
      renderFAQs();
    } else if (tabId === 'tab-settings') {
      updateDebugConsoleDisplay();
    }
  });
});

// ================= V2 Canned Responses handler =================

function initCannedResponses() {
  cannedResponsesTray.querySelectorAll('.canned-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const shortcutText = pill.getAttribute('data-text');
      adminChatTextInput.value = shortcutText;
      adminChatTextInput.focus();
    });
  });
}

// ================= Customer Chat View =================

function initCustomerChat() {
  // Toggle Chat Box
  chatTrigger.addEventListener('click', () => {
    chatWidgetBox.classList.toggle('active');
    widgetNotificationDot.style.display = 'none';
    if (chatWidgetBox.classList.contains('active')) {
      renderCustomerMessages();
      chatUserInput.focus();
    }
  });

  btnCloseChat.addEventListener('click', () => {
    chatWidgetBox.classList.remove('active');
  });

  // Reset Chat Widget
  btnChatReset.addEventListener('click', () => {
    const settings = getSettings();
    const conversations = getConversations();
    
    const filtered = conversations.filter(c => c.id !== activeWidgetConvId);
    
    const newConv = {
      id: activeWidgetConvId,
      customerName: 'Guest Customer',
      customerAvatar: 'GC',
      category: 'Support',
      status: 'active',
      sentiment: 'neutral',
      startedAt: new Date().toISOString(),
      messages: [
        { 
          sender: 'ai', 
          text: `Hi there! I am ${settings.botName}, your assistant. How can I help you today at ${settings.companyName}?`, 
          timestamp: new Date().toISOString() 
        }
      ]
    };
    
    filtered.unshift(newConv);
    saveConversations(filtered);
    renderCustomerMessages();
    
    if (selectedAdminConvId === activeWidgetConvId) {
      renderActiveAdminChat();
    }
  });

  // Message Send Buttons
  btnChatSend.addEventListener('click', sendCustomerMessage);
  chatUserInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendCustomerMessage();
  });

  // Quick reply chips
  quickRepliesContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('reply-chip')) {
      const query = e.target.textContent;
      chatUserInput.value = query;
      sendCustomerMessage();
    }
  });

  // V2 File attachment buttons trigger
  btnChatAttach.addEventListener('click', () => {
    chatFileInput.click();
  });

  chatFileInput.addEventListener('change', handleWidgetFileAttach);

  // V2 UI/UX: Wire up storefront "Ask Aethera" product triggers
  document.querySelectorAll('.product-ask-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const productName = btn.getAttribute('data-product');
      // Slide open the chat widget
      chatWidgetBox.classList.add('active');
      widgetNotificationDot.style.display = 'none';
      renderCustomerMessages();
      
      // Auto-pre-fill user input and focus
      chatUserInput.value = `Can you tell me about the ${productName}?`;
      chatUserInput.focus();
      
      // Trigger sending automatically for seamless user friendliness
      sendCustomerMessage();
    });
  });

  updateWidgetBotProfile();
  renderCustomerMessages();
}

function updateWidgetBotProfile() {
  const settings = getSettings();
  widgetBotName.textContent = settings.botName;
  widgetBotAvatar.textContent = settings.botName.substring(0, 2).toUpperCase();
}

// Render Messages inside customer widget
function renderCustomerMessages() {
  const conversations = getConversations();
  let widgetConv = conversations.find(c => c.id === activeWidgetConvId);
  
  if (!widgetConv) {
    const settings = getSettings();
    widgetConv = {
      id: activeWidgetConvId,
      customerName: 'Guest Customer',
      customerAvatar: 'GC',
      category: 'Support',
      status: 'active',
      sentiment: 'neutral',
      startedAt: new Date().toISOString(),
      messages: [
        { 
          sender: 'ai', 
          text: `Hi there! I am ${settings.botName}, your assistant. How can I help you today at ${settings.companyName}?`, 
          timestamp: new Date().toISOString() 
        }
      ]
    };
    conversations.unshift(widgetConv);
    saveConversations(conversations);
  }

  // Update status based on human presence
  const botStatus = document.getElementById('widget-bot-status');
  if (widgetConv.agentIntervened) {
    botStatus.innerHTML = '<i data-lucide="user" style="width: 10px; height: 10px; stroke: var(--primary);"></i> Agent Joined';
    botStatus.style.color = 'var(--primary)';
  } else {
    botStatus.innerHTML = '<i data-lucide="zap" style="width: 10px; height: 10px;"></i> AI Online';
    botStatus.style.color = 'var(--success)';
  }
  lucide.createIcons();

  chatMessagesContainer.innerHTML = '';
  widgetConv.messages.forEach((msg, idx) => {
    // V2: Wrap inside a msg-bubble-container to hold thumbs rating
    const container = document.createElement('div');
    const senderType = msg.sender === 'customer' ? 'customer' : (msg.sender === 'system' ? 'system' : 'ai');
    container.className = `msg-bubble-container ${senderType}`;

    const bubble = document.createElement('div');
    bubble.className = `msg-bubble ${senderType}`;
    
    // Add custom styling for human agent responses in client widget
    if (msg.sender === 'agent') {
      bubble.style.borderLeft = '3px solid var(--primary)';
    }

    if (msg.attachment) {
      // Render file preview structure inside bubble
      bubble.innerHTML = `
        <div>${msg.text}</div>
        <div class="file-attachment-card">
          <i data-lucide="file-text" style="stroke: var(--primary); flex-shrink: 0;"></i>
          <div class="file-attachment-info">
            <span class="file-attachment-name" title="${msg.attachment.name}">${msg.attachment.name}</span>
            <span class="file-attachment-size">${msg.attachment.size}</span>
          </div>
        </div>
      `;
    } else {
      bubble.innerHTML = msg.text.replace(/\n/g, '<br>');
    }
    
    container.appendChild(bubble);

    // V2 Thumbs feedback icons under AI messages
    if (msg.sender === 'ai') {
      const feedbackTray = document.createElement('div');
      feedbackTray.className = 'feedback-container';
      
      const likeActive = msg.feedback === 'like' ? 'active' : '';
      const dislikeActive = msg.feedback === 'dislike' ? 'active' : '';
      
      feedbackTray.innerHTML = `
        <button class="feedback-btn like ${likeActive}" data-idx="${idx}" title="Thumbs Up">
          <i data-lucide="thumbs-up" style="width: 11px; height: 11px;"></i>
        </button>
        <button class="feedback-btn dislike ${dislikeActive}" data-idx="${idx}" title="Thumbs Down">
          <i data-lucide="thumbs-down" style="width: 11px; height: 11px;"></i>
        </button>
      `;
      
      // Feedback button events
      feedbackTray.querySelectorAll('.feedback-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetIdx = parseInt(btn.getAttribute('data-idx'));
          const isLike = btn.classList.contains('like');
          handleMessageFeedback(targetIdx, isLike);
        });
      });

      container.appendChild(feedbackTray);
    }

    chatMessagesContainer.appendChild(container);
  });
  
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
  lucide.createIcons();
}

// V2: Customer Message Feedback Ratings Click Handler
function handleMessageFeedback(msgIdx, isLike) {
  const conversations = getConversations();
  const widgetIndex = conversations.findIndex(c => c.id === activeWidgetConvId);
  const widgetConv = conversations[widgetIndex];
  
  const targetMsg = widgetConv.messages[msgIdx];
  const type = isLike ? 'like' : 'dislike';
  
  // Toggle off if already selected
  if (targetMsg.feedback === type) {
    delete targetMsg.feedback;
    widgetConv.sentiment = 'neutral';
  } else {
    targetMsg.feedback = type;
    widgetConv.sentiment = isLike ? 'positive' : 'frustrated';
  }
  
  conversations[widgetIndex] = widgetConv;
  saveConversations(conversations);
  renderCustomerMessages();
  
  // Update admin metrics and console
  updateMetrics();
  if (selectedAdminConvId === activeWidgetConvId) {
    renderActiveAdminChat();
  }
}

// V2: Handle mock file attachments
function handleWidgetFileAttach(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  // Reset input value to trigger changes on same files
  chatFileInput.value = '';
  
  const conversations = getConversations();
  const widgetIndex = conversations.findIndex(c => c.id === activeWidgetConvId);
  const widgetConv = conversations[widgetIndex];
  
  // Create mock size output
  const kbSize = `${Math.round(file.size / 1024)} KB`;
  
  // Add message
  widgetConv.messages.push({
    sender: 'customer',
    text: `Sent a document attachment`,
    attachment: {
      name: file.name,
      size: kbSize
    },
    timestamp: new Date().toISOString()
  });

  widgetConv.category = 'Technical'; // Trigger Technical route on document upload

  conversations[widgetIndex] = widgetConv;
  saveConversations(conversations);
  renderCustomerMessages();
  
  // Update admin panels immediately
  if (elAdminView.classList.contains('active')) {
    renderAdminQueue();
    if (selectedAdminConvId === activeWidgetConvId) {
      renderActiveAdminChat();
    }
  }

  // Trigger typing simulation for AI response
  showTypingIndicator();
  setTimeout(() => {
    hideTypingIndicator();
    widgetConv.messages.push({
      sender: 'ai',
      text: `Thank you for sharing **${file.name}** (${kbSize}). I have successfully received the document and forwarded it to our parsing logs. How can I help you resolve this issue?`,
      timestamp: new Date().toISOString()
    });
    
    conversations[widgetIndex] = widgetConv;
    saveConversations(conversations);
    renderCustomerMessages();
    
    if (elAdminView.classList.contains('active')) {
      renderAdminQueue();
      if (selectedAdminConvId === activeWidgetConvId) {
        renderActiveAdminChat();
      }
    }
  }, 1200);
}

// Send Customer Message Function
async function sendCustomerMessage() {
  const text = chatUserInput.value.trim();
  if (!text || isTyping) return;

  chatUserInput.value = '';
  isTyping = true;

  const conversations = getConversations();
  const widgetConvIndex = conversations.findIndex(c => c.id === activeWidgetConvId);
  const widgetConv = conversations[widgetConvIndex];
  
  const timestamp = new Date().toISOString();
  widgetConv.messages.push({
    sender: 'customer',
    text: text,
    timestamp: timestamp
  });

  // Calculate sentiment and category
  const sentiment = analyzeSentiment(text);
  if (sentiment !== 'neutral') {
    widgetConv.sentiment = sentiment;
  }
  
  const lowerText = text.toLowerCase();
  if (lowerText.includes('refund') || lowerText.includes('charge') || lowerText.includes('billing') || lowerText.includes('price')) {
    widgetConv.category = 'Billing';
  } else if (lowerText.includes('checkout') || lowerText.includes('broken') || lowerText.includes('login') || lowerText.includes('error')) {
    widgetConv.category = 'Technical';
  }

  conversations[widgetConvIndex] = widgetConv;
  saveConversations(conversations);
  renderCustomerMessages();
  
  if (elAdminView.classList.contains('active')) {
    renderAdminQueue();
    if (selectedAdminConvId === activeWidgetConvId) {
      renderActiveAdminChat();
    }
  }

  // 2. Auto-responder or wait for live agent if intervened
  if (widgetConv.agentIntervened) {
    isTyping = false;
    // Play sound buzzer chime and toast alert when customer chats and live agent is active
    showNotificationToast(
      `New Message: ${widgetConv.customerName}`,
      text.substring(0, 50) + (text.length > 50 ? '...' : '')
    );
    return;
  }

  // Check if customer asked to speak to human
  if (lowerText.includes('human') || lowerText.includes('transfer') || lowerText.includes('live agent') || lowerText.includes('support agent')) {
    widgetConv.agentIntervened = true;
    widgetConv.status = 'pending'; // marked for agent attention
    
    widgetConv.messages.push({
      sender: 'system',
      text: 'Transferring session to a live agent. AI assistant is now paused.',
      timestamp: new Date().toISOString()
    });
    
    saveConversations(conversations);
    renderCustomerMessages();
    
    // Trigger toast notification in Admin panel
    showNotificationToast(
      'Handover Requested!',
      'Guest Customer in Live Chat is requesting human agent takeover.'
    );
    
    isTyping = false;
    return;
  }

  // Render typing indicator
  showTypingIndicator();

  try {
    // 3. Generate AI Answer
    const aiResponseText = await generateAIResponse(text, widgetConv.messages);
    
    // Remove typing indicator
    hideTypingIndicator();
    
    // 4. Save response to list
    widgetConv.messages.push({
      sender: 'ai',
      text: aiResponseText,
      timestamp: new Date().toISOString()
    });
    
    // Save state
    conversations[widgetConvIndex] = widgetConv;
    saveConversations(conversations);
    
    // Update Widget GUI
    renderCustomerMessages();
    updateDebugConsoleDisplay(); // V2 Update Diagnostics telemetry console
    
    // Update admin panels if open
    if (elAdminView.classList.contains('active')) {
      renderAdminQueue();
      if (selectedAdminConvId === activeWidgetConvId) {
        renderActiveAdminChat();
      }
    }
  } catch (error) {
    hideTypingIndicator();
    console.error('Failed to get bot reply:', error);
  } finally {
    isTyping = false;
  }
}

function showTypingIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'widget-typing-indicator';
  indicator.className = 'typing-indicator';
  indicator.innerHTML = `
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
    <span class="typing-dot"></span>
  `;
  chatMessagesContainer.appendChild(indicator);
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

function hideTypingIndicator() {
  const indicator = document.getElementById('widget-typing-indicator');
  if (indicator) indicator.remove();
}

// ================= Admin Console Dashboard =================

function refreshAdminUI() {
  updateMetrics();
  renderCharts();
  renderAdminQueue();
  updateDebugConsoleDisplay();
}

function updateMetrics() {
  const conversations = getConversations();
  
  metricTotalConv.textContent = conversations.length;
  
  const activeCount = conversations.filter(c => c.status === 'active' || c.status === 'pending').length;
  metricActiveConv.textContent = activeCount;
  
  const resolvedCount = conversations.filter(c => c.status === 'resolved').length;
  const resolutionRate = conversations.length > 0 ? Math.round((resolvedCount / conversations.length) * 100) : 100;
  metricResolution.textContent = `${resolutionRate}%`;
  
  // V2 CSAT Calculation (based on actual likes/dislikes in widget)
  let totalLikes = 0;
  let totalFeedbacked = 0;
  
  conversations.forEach(c => {
    c.messages.forEach(msg => {
      if (msg.feedback === 'like') {
        totalLikes++;
        totalFeedbacked++;
      } else if (msg.feedback === 'dislike') {
        totalFeedbacked++;
      }
    });
  });

  let csat = 94; // fallback standard
  if (totalFeedbacked > 0) {
    csat = Math.round((totalLikes / totalFeedbacked) * 100);
  } else {
    // Fallback formula mapping based on sentiment fields
    const positiveCount = conversations.filter(c => c.sentiment === 'positive').length;
    const totalSentimented = conversations.filter(c => c.sentiment !== 'neutral').length;
    if (totalSentimented > 0) {
      csat = Math.round((positiveCount / totalSentimented) * 30) + 70;
    }
  }

  metricCsat.textContent = `${csat}%`;
}

function renderCharts() {
  const conversations = getConversations();

  const categoryCounts = { Billing: 0, Support: 0, Technical: 0, Feedback: 0 };
  const sentimentCounts = { positive: 0, neutral: 0, frustrated: 0 };
  
  conversations.forEach(c => {
    if (categoryCounts[c.category] !== undefined) categoryCounts[c.category]++;
    if (sentimentCounts[c.sentiment] !== undefined) sentimentCounts[c.sentiment]++;
  });

  const ctxVol = document.getElementById('chart-volume').getContext('2d');
  if (volumeChartInstance) volumeChartInstance.destroy();
  
  const theme = document.documentElement.getAttribute('data-theme');
  const labelColor = theme === 'light' ? '#374151' : '#f3f4f6';
  const gridColor = theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';

  volumeChartInstance = new Chart(ctxVol, {
    type: 'bar',
    data: {
      labels: ['Positive Sentiment', 'Neutral State', 'Frustrated Users'],
      datasets: [{
        label: 'Sessions count',
        data: [sentimentCounts.positive, sentimentCounts.neutral, sentimentCounts.frustrated],
        backgroundColor: [
          'rgba(16, 185, 129, 0.65)',  // Emerald HSL
          'rgba(245, 158, 11, 0.65)',  // Amber HSL
          'rgba(244, 63, 94, 0.65)'    // Rose HSL
        ],
        borderColor: [
          'rgb(16, 185, 129)',
          'rgb(245, 158, 11)',
          'rgb(244, 63, 94)'
        ],
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          grid: { color: gridColor },
          ticks: { color: labelColor, stepSize: 1 }
        },
        x: {
          grid: { display: false },
          ticks: { color: labelColor }
        }
      }
    }
  });

  const ctxCat = document.getElementById('chart-categories').getContext('2d');
  if (categoryChartInstance) categoryChartInstance.destroy();

  categoryChartInstance = new Chart(ctxCat, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categoryCounts),
      datasets: [{
        data: Object.values(categoryCounts),
        backgroundColor: [
          '#6366f1', // Indigo
          '#06b6d4', // Cyan
          '#f59e0b', // Amber
          '#ec4899'  // Pink
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: labelColor }
        }
      },
      cutout: '65%'
    }
  });
}

// ================= Live Chats Panel =================

function renderAdminQueue() {
  const conversations = getConversations();
  const searchVal = queueSearch.value.toLowerCase().trim();
  
  chatQueueList.innerHTML = '';
  
  const filtered = conversations.filter(c => {
    return c.customerName.toLowerCase().includes(searchVal) || c.category.toLowerCase().includes(searchVal);
  });

  if (filtered.length === 0) {
    chatQueueList.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px;">No conversations found</div>';
    return;
  }

  filtered.forEach(conv => {
    const item = document.createElement('div');
    item.className = `queue-item ${conv.id === selectedAdminConvId ? 'active' : ''}`;
    
    const lastMsg = conv.messages[conv.messages.length - 1];
    const lastMsgText = lastMsg ? lastMsg.text : 'No messages';
    
    item.innerHTML = `
      <div class="queue-item-meta">
        <div class="queue-customer-avatar">${conv.customerAvatar}</div>
        <div class="queue-customer-details">
          <h4>${conv.customerName}</h4>
          <p>${lastMsgText}</p>
        </div>
      </div>
      <div class="queue-badges-box">
        <span class="sentiment-dot ${conv.sentiment}"></span>
        <span class="status-badge ${conv.status}">${conv.status}</span>
      </div>
    `;
    
    item.addEventListener('click', () => {
      selectedAdminConvId = conv.id;
      renderAdminQueue();
      renderActiveAdminChat();
    });
    
    chatQueueList.appendChild(item);
  });
}

queueSearch.addEventListener('input', renderAdminQueue);

// Render Active Conversation Chat Workspace in Admin Panel
function renderActiveAdminChat() {
  const conversations = getConversations();
  const conv = conversations.find(c => c.id === selectedAdminConvId);
  
  if (!conv) {
    activeChatUsername.textContent = 'Select a conversation';
    activeChatMeta.textContent = 'No active chat selection';
    activeChatActions.style.display = 'none';
    adminChatInputArea.style.display = 'none';
    cannedResponsesTray.style.display = 'none';
    customerProfileSidebar.style.display = 'none';
    workspaceMessagesScroll.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted);">
        <i data-lucide="message-square" style="width: 48px; height: 48px; margin-bottom: 12px;"></i>
        <p>Select a customer conversation to review transcripts, check sentiment, or intervene.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  activeChatUsername.textContent = conv.customerName;
  activeChatMeta.textContent = `${conv.category} Ticket • Status: ${conv.status.toUpperCase()}`;
  activeChatActions.style.display = 'flex';
  adminChatInputArea.style.display = 'flex';
  
  // V2 Canned Response Tray: Only show canned responses if agent is intervening
  if (conv.agentIntervened) {
    cannedResponsesTray.style.display = 'flex';
    btnAdminTakeover.innerHTML = '<i data-lucide="shield-check" style="width: 16px; height: 16px;"></i> Connected';
    btnAdminTakeover.classList.remove('primary');
    btnAdminTakeover.style.backgroundColor = 'var(--success-bg)';
    btnAdminTakeover.style.color = 'var(--success)';
  } else {
    cannedResponsesTray.style.display = 'none';
    btnAdminTakeover.innerHTML = '<i data-lucide="user-cog" style="width: 16px; height: 16px;"></i> Intervene';
    btnAdminTakeover.classList.add('primary');
    btnAdminTakeover.style.backgroundColor = '';
    btnAdminTakeover.style.color = '';
  }

  // Populate Customer details card
  customerProfileSidebar.style.display = 'flex';
  profileAvatar.textContent = conv.customerAvatar;
  profileName.textContent = conv.customerName;
  profileSentimentLabel.innerHTML = `Sentiment: <b style="text-transform: capitalize; color: var(--${conv.sentiment === 'frustrated' ? 'danger' : (conv.sentiment === 'positive' ? 'success' : 'warning')})">${conv.sentiment}</b>`;
  profileCategory.textContent = conv.category;
  profileTicketId.textContent = `#${conv.id.substring(5).toUpperCase()}`;
  profileStartedAt.textContent = new Date(conv.startedAt).toLocaleString();

  // Populate Conversation messages log
  workspaceMessagesScroll.innerHTML = '';
  conv.messages.forEach(msg => {
    const bubble = document.createElement('div');
    const senderClass = msg.sender === 'customer' ? 'customer' : (msg.sender === 'system' ? 'system' : 'ai');
    bubble.className = `msg-bubble ${senderClass}`;
    
    if (msg.sender === 'agent') {
      bubble.style.borderLeft = '3px solid var(--primary)';
      bubble.style.backgroundColor = 'var(--primary-glow)';
    }

    let bodyText = '';
    if (msg.attachment) {
      bodyText = `
        <div>${msg.text}</div>
        <div class="file-attachment-card">
          <i data-lucide="file-text" style="stroke: var(--primary); flex-shrink: 0;"></i>
          <div class="file-attachment-info">
            <span class="file-attachment-name" title="${msg.attachment.name}">${msg.attachment.name}</span>
            <span class="file-attachment-size">${msg.attachment.size}</span>
          </div>
        </div>
      `;
    } else {
      bodyText = msg.text.replace(/\n/g, '<br>');
    }

    // Add optional feedback indicator on agent side
    let feedbackHTML = '';
    if (msg.feedback) {
      feedbackHTML = ` • <span style="color: var(--${msg.feedback === 'like' ? 'success' : 'danger'}); font-weight:600;"><i data-lucide="${msg.feedback === 'like' ? 'thumbs-up' : 'thumbs-down'}" style="width:10px; height:10px; display:inline-block; vertical-align:middle;"></i> Rating: ${msg.feedback.toUpperCase()}</span>`;
    }

    bubble.innerHTML = `
      <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 4px; display: flex; justify-content: space-between;">
        <span>${msg.sender === 'customer' ? conv.customerName : (msg.sender === 'agent' ? 'Agent (You)' : 'AI Copilot')}${feedbackHTML}</span>
        <span>${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div>${bodyText}</div>
    `;
    workspaceMessagesScroll.appendChild(bubble);
  });
  
  workspaceMessagesScroll.scrollTop = workspaceMessagesScroll.scrollHeight;
  lucide.createIcons();
}

// Intervene / Takeover button handler
btnAdminTakeover.addEventListener('click', () => {
  if (!selectedAdminConvId) return;

  const conversations = getConversations();
  const convIndex = conversations.findIndex(c => c.id === selectedAdminConvId);
  const conv = conversations[convIndex];

  conv.agentIntervened = !conv.agentIntervened;
  
  if (conv.agentIntervened) {
    conv.status = 'active';
    conv.messages.push({
      sender: 'system',
      text: 'Support agent has intervened. Chatting directly as support manager.',
      timestamp: new Date().toISOString()
    });
  } else {
    conv.messages.push({
      sender: 'system',
      text: 'Support manager disconnected. AI assistant is now handling chats.',
      timestamp: new Date().toISOString()
    });
  }

  conversations[convIndex] = conv;
  saveConversations(conversations);
  
  renderActiveAdminChat();
  renderAdminQueue();
  updateMetrics();
  
  // Sync client chat widget visually if visible
  if (chatWidgetBox.classList.contains('active')) {
    renderCustomerMessages();
  }
});

// Resolve Ticket Button handler
btnAdminCloseTicket.addEventListener('click', () => {
  if (!selectedAdminConvId) return;

  const conversations = getConversations();
  const convIndex = conversations.findIndex(c => c.id === selectedAdminConvId);
  const conv = conversations[convIndex];

  conv.status = 'resolved';
  conv.agentIntervened = false; // Disconnect agent on resolve
  conv.messages.push({
    sender: 'system',
    text: 'Ticket resolved and marked closed. AI connection reset.',
    timestamp: new Date().toISOString()
  });

  conversations[convIndex] = conv;
  saveConversations(conversations);

  renderActiveAdminChat();
  renderAdminQueue();
  updateMetrics();
  
  if (chatWidgetBox.classList.contains('active')) {
    renderCustomerMessages();
  }
});

// Send Agent Message
function sendAdminMessage() {
  const text = adminChatTextInput.value.trim();
  if (!text || !selectedAdminConvId) return;

  adminChatTextInput.value = '';

  const conversations = getConversations();
  const convIndex = conversations.findIndex(c => c.id === selectedAdminConvId);
  const conv = conversations[convIndex];

  conv.messages.push({
    sender: 'agent',
    text: text,
    timestamp: new Date().toISOString()
  });
  
  if (!conv.agentIntervened) {
    conv.agentIntervened = true;
    conv.messages.push({
      sender: 'system',
      text: 'Auto-intervened due to active agent typing.',
      timestamp: new Date().toISOString()
    });
  }
  
  conv.status = 'active';
  conversations[convIndex] = conv;
  saveConversations(conversations);

  renderActiveAdminChat();
  renderAdminQueue();
  updateMetrics();

  // Instantly reflect in client widget
  if (chatWidgetBox.classList.contains('active')) {
    renderCustomerMessages();
  }
}

btnAdminChatSend.addEventListener('click', sendAdminMessage);
adminChatTextInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendAdminMessage();
});

// ================= FAQ Articles View =================

function initFAQs() {
  btnOpenAddFaqModal.addEventListener('click', () => {
    addFaqModal.classList.add('active');
  });

  btnCloseFaqModal.addEventListener('click', () => {
    addFaqModal.classList.remove('active');
  });

  btnCancelFaq.addEventListener('click', () => {
    addFaqModal.classList.remove('active');
    clearFaqForm();
  });

  btnSubmitFaq.addEventListener('click', () => {
    const question = document.getElementById('faq-question').value.trim();
    const category = document.getElementById('faq-category').value;
    const answer = document.getElementById('faq-answer').value.trim();

    if (!question || !answer) {
      alert('Please fill in both Question and Answer fields.');
      return;
    }

    const faqs = getFAQs();
    const newFaq = {
      id: `faq_${Date.now()}`,
      question: question,
      category: category,
      answer: answer
    };

    faqs.unshift(newFaq);
    saveFAQs(faqs);
    renderFAQs();

    addFaqModal.classList.remove('active');
    clearFaqForm();
  });

  // V2 Auto FAQ Generator Handler
  btnGenerateAIFAQs.addEventListener('click', handleAutoFAQGeneration);

  faqsSearch.addEventListener('input', renderFAQs);
  renderFAQs();
}

function clearFaqForm() {
  document.getElementById('faq-question').value = '';
  document.getElementById('faq-answer').value = '';
  document.getElementById('faq-category').value = 'Support';
}

function renderFAQs() {
  const faqs = getFAQs();
  const searchVal = faqsSearch.value.toLowerCase().trim();
  
  faqCardsList.innerHTML = '';

  const filtered = faqs.filter(faq => {
    return faq.question.toLowerCase().includes(searchVal) || faq.answer.toLowerCase().includes(searchVal) || faq.category.toLowerCase().includes(searchVal);
  });

  if (filtered.length === 0) {
    faqCardsList.innerHTML = '<div style="grid-column: 1/-1; padding: 40px 20px; text-align: center; color: var(--text-muted);">No matching FAQs found in knowledge base</div>';
    return;
  }

  filtered.forEach(faq => {
    const card = document.createElement('div');
    card.className = 'faq-item-card';
    card.innerHTML = `
      <div class="faq-content">
        <h3>${faq.question} <span class="faq-category-badge">${faq.category}</span></h3>
        <p>${faq.answer}</p>
      </div>
      <button class="faq-delete-btn" title="Delete FAQ Article">
        <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
      </button>
    `;

    card.querySelector('.faq-delete-btn').addEventListener('click', () => {
      if (confirm('Are you sure you want to delete this FAQ article?')) {
        const currentFaqs = getFAQs();
        const updated = currentFaqs.filter(f => f.id !== faq.id);
        saveFAQs(updated);
        renderFAQs();
      }
    });

    faqCardsList.appendChild(card);
  });
  
  lucide.createIcons();
}

// V2 Auto FAQ Generation using Gemini API
async function handleAutoFAQGeneration() {
  const settings = getSettings();
  const apiKey = settings.apiKey;
  
  if (!apiKey || apiKey.trim().length === 0) {
    alert('Please enter and save a valid Gemini Developer API Key in the "System Settings" tab before auto-generating articles.');
    return;
  }

  const originalText = btnGenerateAIFAQs.innerHTML;
  btnGenerateAIFAQs.innerHTML = '<i data-lucide="loader" style="animation: typingBounce 1s infinite;"></i> Generating FAQ...';
  btnGenerateAIFAQs.disabled = true;
  lucide.createIcons();

  try {
    const generated = await generateAIFAQs(settings.companyName, settings.botName, apiKey);
    
    // Save to storage
    const currentFaqs = getFAQs();
    const merged = [...generated, ...currentFaqs];
    saveFAQs(merged);
    
    renderFAQs();
    alert(`Successfully generated 5 custom FAQ articles for "${settings.companyName}" using Gemini 1.5 Flash!`);
  } catch (err) {
    console.error('FAQ Auto Generation failed:', err);
    alert('Failed to generate FAQs: ' + err.message);
  } finally {
    btnGenerateAIFAQs.innerHTML = originalText;
    btnGenerateAIFAQs.disabled = false;
    lucide.createIcons();
  }
}

// ================= System Settings View =================

function initSettings() {
  const settings = getSettings();
  
  settingsBotName.value = settings.botName;
  settingsCompanyName.value = settings.companyName;
  settingsSystemPrompt.value = settings.systemPrompt;
  settingsApiKey.value = settings.apiKey;

  // Visibility toggle
  btnToggleApiVisibility.addEventListener('click', () => {
    const type = settingsApiKey.getAttribute('type') === 'password' ? 'text' : 'password';
    settingsApiKey.setAttribute('type', type);
    
    if (type === 'text') {
      btnToggleApiVisibility.innerHTML = '<i data-lucide="eye-off" style="width: 16px; height: 16px;"></i>';
    } else {
      btnToggleApiVisibility.innerHTML = '<i data-lucide="eye" style="width: 16px; height: 16px;"></i>';
    }
    lucide.createIcons();
  });

  // Save Settings Button
  btnSaveSettings.addEventListener('click', () => {
    const botName = settingsBotName.value.trim() || 'Aethera';
    const companyName = settingsCompanyName.value.trim() || 'AetherCart';
    const systemPrompt = settingsSystemPrompt.value.trim();
    const apiKey = settingsApiKey.value.trim();

    const currentSettings = getSettings();
    const newSettings = {
      ...currentSettings,
      botName,
      companyName,
      systemPrompt,
      apiKey
    };

    saveSettings(newSettings);
    updateWidgetBotProfile();
    updateDebugConsoleDisplay();
    alert('AI Support settings updated successfully!');
  });

  // Factory Reset
  btnFactoryReset.addEventListener('click', () => {
    if (confirm('WARNING: This will delete all chat history, budget/AI settings, and customized FAQs, and reset everything to seed data. Proceed?')) {
      resetData();
      window.location.reload();
    }
  });

  updateDebugConsoleDisplay();
}

// ================= V2 developer Diagnostics telemetry console =================

function updateDebugConsoleDisplay() {
  // Read latest details from AI engine module
  const debugInfo = getLatestDebugInfo();
  
  if (!debugPrompt || !debugConfidence || !debugTokens || !debugTimestamp || !debugRawJson) return;

  debugPrompt.textContent = debugInfo.prompt || 'None';
  debugConfidence.textContent = `${debugInfo.confidence}%`;
  debugTokens.textContent = debugInfo.tokens || '0';
  debugTimestamp.textContent = debugInfo.timestamp ? new Date(debugInfo.timestamp).toLocaleTimeString() : 'None';
  
  if (debugInfo.rawPayload) {
    debugRawJson.textContent = JSON.stringify(debugInfo.rawPayload, null, 2);
  } else {
    debugRawJson.textContent = 'Waiting for messages to capture payload...';
  }
}
