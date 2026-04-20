// Rule-based intent detection for the HourStack AI chatbot.
// Only catches SIMPLE, clear-cut commands. Complex queries go to Groq AI.

export interface DetectedIntent {
  intent: string;
  params: Record<string, string>;
  raw: string;
}

interface IntentPattern {
  intent: string;
  patterns: RegExp[];
  extract?: (match: RegExpMatchArray, raw: string) => Record<string, string>;
  maxLength?: number; // Don't match if input is longer than this
}

/**
 * Check if a message is "complex" — has multiple clauses, questions,
 * or conversational language that should be handled by AI.
 */
function isComplexQuery(input: string): boolean {
  const wordCount = input.split(/\s+/).length;
  // Long messages (>15 words) are likely conversational
  if (wordCount > 15) return true;
  // Contains question words with elaborate context
  if (/\b(why|how come|what if|could you|would you|can you explain|tell me about|i('m| am) wondering)\b/i.test(input)) return true;
  // Contains multiple sentences
  if ((input.match(/[.?!]/g) || []).length >= 2) return true;
  // Contains "and" with multiple actions
  if (/\band\b.*\band\b/i.test(input)) return true;
  return false;
}

const INTENT_PATTERNS: IntentPattern[] = [
  // ===== Time Logging (only match clear patterns) =====
  {
    intent: 'LOG_TIME',
    patterns: [
      /^log\s+(\d+\.?\d*)\s*h(?:ours?)?\s+(?:on\s+)?(.+)/i,
      /^(\d+\.?\d*)\s*h(?:ours?)?\s+(?:on\s+)?(.+?)(?:\s+today|\s+yesterday)?$/i,
      /^log\s+time$/i,
      /^add\s+(?:an?\s+)?entry$/i,
      /^track\s+(\d+\.?\d*)\s*h/i,
    ],
    extract: (match, raw) => {
      const hours = match[1] || '';
      const rawProject = match[2] || '';

      // Strip trailing clauses from project name
      const project = rawProject
        .replace(/\s+from\s+\d.*/i, '')
        .replace(/\s+at\s+\d.*/i, '')
        .replace(/\s+on\s+\d.*/i, '')
        .replace(/\s+on\s+(?:mon|tue|wed|thu|fri|sat|sun).*/i, '')
        .replace(/\s+for\s+(?:task|activity).*/i, '')
        .replace(/\s+and\s+for\s+.*/i, '')
        .replace(/\s+(?:today|yesterday|tomorrow).*/i, '')
        .replace(/[,.].*$/, '')
        .trim();

      // Extract time range
      const timeMatch = raw.match(/(?:from\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:to|-)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
      const startTime = timeMatch?.[1] || '';
      const endTime = timeMatch?.[2] || '';

      // Extract task
      const taskMatch = raw.match(/(?:for\s+(?:task|activity)\s+)(.+?)(?:\s+on\s+|\s+from\s+|$)/i)
        || raw.match(/(?:for\s+task\s+)(.+)/i);
      const task = taskMatch?.[1]?.trim() || '';

      // Extract date
      let date = 'today';
      if (/yesterday/i.test(raw)) date = 'yesterday';
      if (/tomorrow/i.test(raw)) date = 'tomorrow';
      const dateMatch = raw.match(/on\s+(\d{1,2})(?:st|nd|rd|th)?/i);
      if (dateMatch) date = dateMatch[1];

      const noteMatch = raw.match(/(?:notes?[:\s]+|,\s*)(.+?)$/i);
      const note = noteMatch?.[1] || '';

      return { hours, project, startTime, endTime, task, date, note, _complex: 'true' };
    },
  },
  {
    intent: 'COPY_YESTERDAY',
    patterns: [/^same as yesterday$/i, /^copy yesterday$/i, /^duplicate yesterday$/i],
  },

  // ===== Queries (strict patterns) =====
  {
    intent: 'QUERY_HOURS',
    patterns: [
      /^how\s+(?:many\s+hours|much).*(?:this week|today|logged)/i,
      /^(?:my|total)\s+hours?\s*(?:this week|today)?$/i,
      /^hours?\s+(?:this week|today|so far)$/i,
      /^what(?:'s| is| are) my hours/i,
    ],
    maxLength: 40,
  },
  {
    intent: 'QUERY_GAPS',
    patterns: [/^gaps?\s*(?:this week)?$/i, /^missing (?:hours|entries|days)$/i, /^unlogged days$/i],
    maxLength: 30,
  },
  {
    intent: 'QUERY_BUDGET',
    patterns: [
      /^budget.*(?:left|remaining|status|used)$/i,
      /^remaining budget$/i,
    ],
    maxLength: 30,
  },

  // ===== Timesheet Actions =====
  {
    intent: 'SUBMIT_TIMESHEET',
    patterns: [
      /^submit\s*(?:this week|my timesheet|timesheet|the? week)$/i,
      /^send\s*(?:for )?approval$/i,
    ],
  },

  // ===== Leave =====
  {
    intent: 'REQUEST_LEAVE',
    patterns: [
      /^request.*(?:day|days|leave|vacation|sick|off|wfh)$/i,
      /^(?:take|book|apply)\s+(?:a\s+)?(?:day|leave|vacation|sick|off)/i,
    ],
    extract: (_match, raw) => {
      const daysMatch = raw.match(/(\d+)\s*(?:days?)/i);
      const typeMatch = raw.match(/(sick|vacation|wfh|personal)/i);
      return { days: daysMatch?.[1] || '', type: typeMatch?.[1] || '' };
    },
  },
  {
    intent: 'QUERY_LEAVE_BALANCE',
    patterns: [
      /^(?:how many|check).*(?:leave|vacation|days?).*(?:left|remaining|balance)?$/i,
      /^leave balance$/i,
    ],
    maxLength: 40,
  },

  // ===== Manager: Approvals =====
  {
    intent: 'APPROVE_TIMESHEET',
    patterns: [/^approve\s+(.+?)(?:'s)?\s*timesheet$/i],
    extract: (match) => ({ employeeName: match[1]?.trim() || '' }),
  },
  {
    intent: 'REJECT_TIMESHEET',
    patterns: [/^reject\s+(.+?)(?:'s)?\s*timesheet$/i],
    extract: (match) => ({ employeeName: match[1]?.trim() || '' }),
  },
  {
    intent: 'QUERY_PENDING_APPROVALS',
    patterns: [
      /^pending\s*(?:approvals?|timesheets?)$/i,
      /^what(?:'s| is) pending$/i,
      /^anything to (?:approve|review)$/i,
    ],
  },
  {
    intent: 'QUERY_TEAM_OVERVIEW',
    patterns: [
      /^(?:how is )?(?:the )?team\s*(?:doing|status|overview|hours?)?$/i,
      /^team\s+(?:progress|summary|report)$/i,
    ],
    maxLength: 30,
  },
  {
    intent: 'QUERY_TEAM_ABSENCES',
    patterns: [
      /^who is (?:off|out|on leave)\s*(?:this week|next week|today)?$/i,
      /^team absences$/i,
    ],
  },

  // ===== Navigation =====
  {
    intent: 'NAVIGATE',
    patterns: [
      /^(?:go to|show|open|take me to)\s+(?:the\s+)?(.+)$/i,
      /^navigate to\s+(.+)$/i,
    ],
    extract: (match) => ({ page: match[1]?.trim().toLowerCase() || '' }),
    maxLength: 40,
  },

  // ===== Help =====
  {
    intent: 'HELP',
    patterns: [
      /^(?:help|what can you do|\?|commands|features)$/i,
      /^what (?:can|do) you (?:do|help|know)/i,
      /^how (?:do i|to) use/i,
    ],
  },

  // ===== Greetings (exact matches only) =====
  {
    intent: 'GREETING',
    patterns: [
      /^(?:hi|hello|hey|good morning|good afternoon|good evening|howdy|sup|yo)[\s!,.]*$/i,
    ],
  },
];

/**
 * Detect intent from user input.
 * Complex or long queries return null so they route to Groq AI.
 */
export function detectIntent(input: string): DetectedIntent | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Route complex queries directly to AI
  if (isComplexQuery(trimmed)) return null;

  for (const { intent, patterns, extract, maxLength } of INTENT_PATTERNS) {
    // Skip if input exceeds max length for this pattern
    if (maxLength && trimmed.length > maxLength) continue;

    for (const pattern of patterns) {
      const match = trimmed.match(pattern);
      if (match) {
        const params = extract ? extract(match, trimmed) : {};
        return { intent, params, raw: trimmed };
      }
    }
  }

  return null;
}
