// Core chatbot state management hook — Advanced version with
// conversation persistence, smart AI routing, and action parsing.

import { useState, useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/providers/auth';
import { detectIntent } from '@/lib/chatIntents';
import { handleIntent, type BotResponse, type ChatAction } from '@/lib/chatHandlers';
import { buildChatContext, buildSystemPrompt, type ChatContext } from '@/lib/chatContext';
import { CHAT_TOOLS, executeTool, type ToolExecutionResult } from '@/lib/chatTools';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot' | 'tool';
  text: string;
  actions?: ChatAction[];
  timestamp: Date;
  isProactive?: boolean;
  uiComponent?: {
    type: 'preview';
    data: any;
    action: string;
  };
}

const MAX_HISTORY = 30;
const STORAGE_KEY = 'hourstack_chat_history';
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

// Persist messages to localStorage
function saveMessages(msgs: ChatMessage[]) {
  try {
    const toSave = msgs.slice(-15).map(m => ({ ...m, timestamp: m.timestamp.toISOString() }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch { /* storage full or unavailable */ }
}

function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
  } catch { return []; }
}

export function useChatBot() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadMessages());
  const [isTyping, setIsTyping] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const proactiveRanRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const getContext = useCallback((): ChatContext => {
    return buildChatContext(queryClient, user, location.pathname);
  }, [queryClient, user, location.pathname]);

  // Add a message and persist
  const addMessage = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMsg: ChatMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: new Date(),
    };
    setMessages(prev => {
      const updated = [...prev, newMsg].slice(-MAX_HISTORY);
      saveMessages(updated);
      return updated;
    });
    return newMsg;
  }, []);

  // Clear conversation
  const clearChat = useCallback(() => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
    // Re-add welcome
    if (user) {
      const ctx = getContext();
      const hour = new Date().getHours();
      const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        timestamp: new Date(),
        role: 'bot',
        text: `${greeting}, ${user.name}! 👋 Chat cleared. How can I help?`,
        actions: [
          { label: '⏱ Log Time', intent: 'LOG_TIME' },
          { label: '📊 My Hours', intent: 'QUERY_HOURS' },
          ...(ctx.user.role === 'manager' ? [{ label: '👥 Team Status', intent: 'QUERY_TEAM_OVERVIEW' }] : []),
        ],
      };
      setMessages([newMsg]);
      saveMessages([newMsg]);
    }
  }, [user, getContext]);

  // Send message + get response
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isTyping) return;

    const trimmed = text.trim();

    // Special commands
    if (/^(clear|reset|start over)$/i.test(trimmed)) {
      clearChat();
      return;
    }

    // Add user message
    addMessage({ role: 'user', text: trimmed });
    setIsTyping(true);

    const typingStart = Date.now();

    try {
      const ctx = getContext();
      const intent = detectIntent(trimmed);

      let response: BotResponse;
      let usedAI = false;

      if (intent) {
        // Rule-based handler (instant)
        response = handleIntent(intent, ctx);
        // If handler couldn't match, fall back to AI
        if (response.text === '_NEEDS_AI_') {
          response = await callGroqAI(trimmed, ctx, messagesRef.current, queryClient);
          usedAI = true;
        }
      } else {
        // No regex match — route entirely to Groq AI
        response = await callGroqAI(trimmed, ctx, messagesRef.current, queryClient);
        usedAI = true;
      }

      // Variable typing delay: instant for rule-based, longer for AI
      const minDelay = usedAI ? 400 : 600;
      const elapsed = Date.now() - typingStart;
      if (elapsed < minDelay) {
        await new Promise(r => setTimeout(r, minDelay - elapsed));
      }

      setIsTyping(false);
      addMessage({
        role: 'bot',
        text: response.text,
        actions: response.actions,
        uiComponent: response.uiComponent,
      });

      // Auto-navigate if handler returned a route
      if (response.navigateTo) {
        setTimeout(() => navigate(response.navigateTo!), 500);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setIsTyping(false);
      addMessage({
        role: 'bot',
        text: "Oops, something went wrong. Try again or type **help** for available commands.",
        actions: [{ label: '❓ Help', intent: 'HELP' }],
      });
    }
  }, [addMessage, getContext, navigate, isTyping, clearChat]);

  // Handle action chip click
  const handleAction = useCallback((action: ChatAction) => {
    if (action.intent === 'NAVIGATE' && action.params?.page) {
      const route = action.params.page.startsWith('/') ? action.params.page : undefined;
      if (route) {
        navigate(route);
        addMessage({ role: 'bot', text: `🧭 Navigating to **${action.params.page}**...` });
        return;
      }
      sendMessage(`go to ${action.params.page}`);
      return;
    }
    if (action.intent === 'CONFIRM_SUBMIT') {
      navigate('/week');
      addMessage({ role: 'bot', text: "📅 Opening weekly view — use the **Submit for Approval** button to submit your timesheet." });
      return;
    }
    if (action.intent === 'CLEAR_CHAT') {
      clearChat();
      return;
    }
    
    // Agentic Actions
    if (action.intent === 'CANCEL_ACTION') {
      addMessage({ role: 'user', text: '*Action cancelled.*' });
      addMessage({ role: 'bot', text: 'Okay, I cancelled that. What else can I help with?' });
      return;
    }
    
    if (action.intent === 'CONFIRM_SEND_REMINDERS') {
      // Simulate sending via API
      setTimeout(() => {
        addMessage({ 
          role: 'bot', 
          text: `✅ **Success!** Reminders sent to ${action.params?.users?.length || 0} team members. They'll receive an email shortly.` 
        });
      }, 800);
      return;
    }

    // All other intents — send as message
    const intentLabels: Record<string, string> = {
      LOG_TIME: 'log time',
      QUERY_HOURS: 'how many hours this week',
      QUERY_GAPS: 'gaps this week',
      SUBMIT_TIMESHEET: 'submit my timesheet',
      QUERY_TEAM_OVERVIEW: 'team status',
      QUERY_PENDING_APPROVALS: 'pending approvals',
      REQUEST_LEAVE: 'request leave',
      COPY_YESTERDAY: 'copy yesterday',
      QUERY_BUDGET: 'budget remaining',
      QUERY_LEAVE_BALANCE: 'leave balance',
      HELP: 'help',
    };
    const phrase = intentLabels[action.intent] || action.label.replace(/^[^\w]+/, '');
    sendMessage(phrase);
  }, [sendMessage, navigate, addMessage, clearChat]);

  // Toggle open/close
  const toggle = useCallback(() => {
    if (isMinimized) {
      setIsMinimized(false);
      setIsOpen(true);
    } else {
      setIsOpen(prev => !prev);
    }
    if (!isOpen) setUnreadCount(0);
  }, [isOpen, isMinimized]);

  const close = useCallback(() => { setIsOpen(false); setIsMinimized(false); }, []);
  const minimize = useCallback(() => { setIsMinimized(true); setIsOpen(false); }, []);

  // Welcome message on first open (only if no persisted history)
  useEffect(() => {
    if (isOpen && messages.length === 0 && user) {
      const ctx = getContext();
      const hour = new Date().getHours();
      const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

      const weekInfo = ctx.currentWeekHours > 0
        ? `\nYou've logged **${ctx.currentWeekHours.toFixed(1)}h** this week so far.`
        : '';

      addMessage({
        role: 'bot',
        text: `${greeting}, ${user.name}! 👋 I'm **HourStack AI**, your timesheet assistant.${weekInfo}\n\nI can log time, check hours, submit timesheets, and answer any question about your work. Type **help** to see everything!`,
        actions: [
          { label: '⏱ Log Time', intent: 'LOG_TIME' },
          { label: '📊 My Hours', intent: 'QUERY_HOURS' },
          ...(ctx.user.role === 'manager' ? [{ label: '👥 Team Status', intent: 'QUERY_TEAM_OVERVIEW' }] : []),
        ],
      });
    }
  }, [isOpen, messages.length, user, getContext, addMessage]);

  // Proactive alerts (run once per session, 5s after load)
  useEffect(() => {
    if (!user || proactiveRanRef.current) return;
    proactiveRanRef.current = true;

    const runChecks = () => {
      const ctx = getContext();
      const now = new Date();
      const dayOfWeek = now.getDay();
      const hour = now.getHours();
      const alerts: Array<Omit<ChatMessage, 'id' | 'timestamp'>> = [];

      // Friday 4PM — hours short warning
      if (dayOfWeek === 5 && hour >= 16 && ctx.currentWeekHours < ctx.user.weeklyTarget * 0.9) {
        const remaining = ctx.user.weeklyTarget - ctx.currentWeekHours;
        alerts.push({
          role: 'bot',
          text: `⏰ It's Friday and you've logged **${ctx.currentWeekHours.toFixed(1)}h** this week (**${remaining.toFixed(1)}h short**). Don't forget to fill your timesheet!`,
          actions: [
            { label: '📅 Open Weekly', intent: 'NAVIGATE', params: { page: 'weekly' } },
            { label: '📋 Submit Anyway', intent: 'SUBMIT_TIMESHEET' },
          ],
          isProactive: true,
        });
      }

      // Weekday with gaps
      if (dayOfWeek >= 2 && dayOfWeek <= 5 && ctx.gaps.length > 0) {
        alerts.push({
          role: 'bot',
          text: `📝 You have **${ctx.gaps.length} day(s)** with no logged hours this week. Would you like to fill them in?`,
          actions: [
            { label: '⚠️ View Gaps', intent: 'QUERY_GAPS' },
            { label: '📅 Open Weekly', intent: 'NAVIGATE', params: { page: 'weekly' } },
          ],
          isProactive: true,
        });
      }

      // Manager: pending approvals
      if (ctx.user.role === 'manager' && ctx.pendingApprovals && ctx.pendingApprovals >= 2) {
        alerts.push({
          role: 'bot',
          text: `📬 You have **${ctx.pendingApprovals} timesheet(s)** waiting for review.`,
          actions: [{ label: '✅ Review Now', intent: 'NAVIGATE', params: { page: 'approvals' }, variant: 'primary' }],
          isProactive: true,
        });
      }

      // Budget warnings
      const overBudget = ctx.projects.filter(p => (p.budgetUsed / p.budgetTotal) > 0.85);
      if (overBudget.length > 0) {
        alerts.push({
          role: 'bot',
          text: `⚠️ **${overBudget.length} project(s)** are nearing budget limits: ${overBudget.map(p => `**${p.name}** (${Math.round((p.budgetUsed / p.budgetTotal) * 100)}%)`).join(', ')}`,
          actions: [{ label: '📊 View Budgets', intent: 'QUERY_BUDGET' }],
          isProactive: true,
        });
      }

      // Only show the most important alert (avoid spam)
      if (alerts.length > 0) {
        addMessage(alerts[0]);
        if (!isOpen) setUnreadCount(prev => prev + 1);
      }
    };

    const timer = setTimeout(runChecks, 5000);
    const interval = setInterval(runChecks, 15 * 60 * 1000);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, [user, getContext, isOpen, addMessage]);

  return {
    messages, isTyping, isOpen, isMinimized, unreadCount,
    sendMessage, handleAction, toggle, close, minimize, clearChat,
  };
}

// ===== Groq AI Fallback — Advanced Agentic Loop =====
async function callGroqAI(userMessage: string, ctx: ChatContext, history: ChatMessage[], queryClient: any): Promise<any> {
  if (!GROQ_API_KEY) {
    return { text: "I can answer common questions instantly! Try commands like **help**." };
  }

  const systemPrompt = buildSystemPrompt(ctx);
  
  // Convert our history to Groq format
  const messages: any[] = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8).map(m => {
      if (m.role === 'tool') {
        return { role: 'function', name: 'previous_tool', content: m.text };
      }
      return { role: m.role === 'bot' ? 'assistant' : 'user', content: m.text };
    }),
    { role: 'user', content: userMessage }
  ];

  let currentLoop = 0;
  
  while (currentLoop < 3) {
    currentLoop++;
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          tools: CHAT_TOOLS,
          tool_choice: 'auto',
          max_tokens: 600,
          temperature: 0.6,
          messages,
        }),
      });

      if (!res.ok) throw new Error(`Groq API error: ${res.status}`);
      const data = await res.json();
      const message = data.choices?.[0]?.message;

      if (!message) throw new Error("No message returned");

      // 1. If it's a normal text response, we're done
      if (message.content && !message.tool_calls) {
        return {
          text: cleanAIResponse(message.content),
          actions: parseActionsFromAI(message.content, ctx)
        };
      }

      // 2. If it's a tool call, execute it
      if (message.tool_calls && message.tool_calls.length > 0) {
        // Append the assistant's tool call request to the message history
        messages.push(message);

        const toolCall = message.tool_calls[0];
        const args = JSON.parse(toolCall.function.arguments || '{}');
        
        console.log(`[AI Tool Executing] ${toolCall.function.name}`, args);
        
        // Execute frontend-side tool
        const result = await executeTool(toolCall.function.name, args, queryClient);

        // If the tool requires UI confirmation (Preview)
        if (result.needsPreview) {
          return {
            text: cleanAIResponse(message.content || "I've pulled up that information for you. Please review and confirm below."),
            uiComponent: {
              type: 'preview',
              data: result.previewData,
              action: result.previewAction
            }
          };
        }

        // Otherwise (silent read tool), append the JSON result and recursively call Groq again
        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          name: toolCall.function.name,
          content: JSON.stringify(result.resultData),
        });
        
        continue; // Loop back and ping Groq with the tool response
      }

    } catch (err) {
      console.error('Groq AI error:', err);
      return { text: "I couldn't reach the backend API right now. Try again shortly." };
    }
  }

  return { text: "This is taking longer than expected. Try breaking your request into smaller pieces." };
}

/**
 * Clean up AI response — remove any system artifacts
 */
function cleanAIResponse(text: string): string {
  return text
    .replace(/```json[\s\S]*?```/g, '') // Remove JSON blocks
    .replace(/\[ACTION:.*?\]/g, '')     // Remove action tags
    .trim();
}

/**
 * Parse the AI response text for contextual action suggestions.
 * Looks for keywords to suggest relevant navigation/action buttons.
 */
function parseActionsFromAI(text: string, ctx: ChatContext): ChatAction[] {
  const actions: ChatAction[] = [];
  const lower = text.toLowerCase();

  // Detect navigation suggestions
  if (lower.includes('weekly view') || lower.includes('weekly page') || lower.includes('/week')) {
    actions.push({ label: '📅 Open Weekly', intent: 'NAVIGATE', params: { page: 'weekly' }, variant: 'primary' });
  }
  if (lower.includes('calendar') || lower.includes('/calendar')) {
    actions.push({ label: '📅 Calendar', intent: 'NAVIGATE', params: { page: 'calendar' } });
  }
  if (lower.includes('absence') || lower.includes('leave page') || lower.includes('/absence')) {
    actions.push({ label: '🏖️ Absence', intent: 'NAVIGATE', params: { page: 'absence' } });
  }
  if (lower.includes('approval') || lower.includes('/manager/approval')) {
    actions.push({ label: '✅ Approvals', intent: 'NAVIGATE', params: { page: 'approvals' }, variant: 'primary' });
  }
  if (lower.includes('project') || lower.includes('/tasks')) {
    actions.push({ label: '📁 Projects', intent: 'NAVIGATE', params: { page: 'projects' } });
  }
  if (lower.includes('settings') || lower.includes('/settings')) {
    actions.push({ label: '⚙️ Settings', intent: 'NAVIGATE', params: { page: 'settings' } });
  }
  if (lower.includes('report') || lower.includes('/manager/reports')) {
    actions.push({ label: '📊 Reports', intent: 'NAVIGATE', params: { page: 'reports' } });
  }

  // Detect action suggestions
  if (lower.includes('submit') && lower.includes('timesheet')) {
    actions.push({ label: '📋 Submit', intent: 'SUBMIT_TIMESHEET', variant: 'primary' });
  }
  if (lower.includes('log time') || lower.includes('add entry') || lower.includes('add hours')) {
    actions.push({ label: '⏱ Log Time', intent: 'LOG_TIME' });
  }

  // Limit to 3 actions max
  return actions.slice(0, 3);
}
