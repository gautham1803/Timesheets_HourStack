import { QueryClient } from '@tanstack/react-query';
import { api } from './api';

// ===== TOOL DECLARATIONS FOR GROQ =====

export const CHAT_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_project_details",
      description: "Search the database for a specific project's details, budget, and logged hours progress.",
      parameters: {
        type: "object",
        properties: {
          project_name: {
            type: "string",
            description: "The name or partial name of the project (e.g., 'Webilent', 'Tymelytics').",
          },
        },
        required: ["project_name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_all_projects",
      description: "Returns a list of all active projects the user or team is working on. Use this when the user asks for all projects, a summary of projects, or what they are working on.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_employee_status",
      description: "Search the database to see how many hours a specific employee or team member has logged this week.",
      parameters: {
        type: "object",
        properties: {
          employee_name: {
            type: "string",
            description: "Name of the employee (e.g., 'Gautham', 'Ganesh').",
          },
        },
        required: ["employee_name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "prepare_reminders",
      description: "Prepares notifications to send to users who haven't submitted their timesheets or haven't met their hourly targets. MUST be used when the user asks to send reminders or notifications.",
      parameters: {
        type: "object",
        properties: {
          reason: {
            type: "string",
            description: "The reason for the reminder (e.g., 'Missing Timesheet', 'Low Hours').",
          },
        },
        required: ["reason"],
      },
    },
  },
];

// ===== TOOL EXECUTIONS =====

export interface ToolExecutionResult {
  toolName: string;
  resultData?: any;
  needsPreview?: boolean;   // If true, the frontend stops and renders a card
  previewData?: any;        // Data passed to the React preview card
  previewAction?: string;   // Identifier for the final action to run upon approval
}

/**
 * Execute a tool. Returns the data to send back to Groq OR data to render a preview UI.
 */
export async function executeTool(
  toolName: string,
  args: any,
  queryClient: QueryClient
): Promise<ToolExecutionResult> {
  
  if (toolName === 'get_project_details') {
    try {
      // 1. Try local cache first
      let projects = queryClient.getQueryData<any[]>(['projects']);
      if (!projects || projects.length === 0) {
        // 2. Fetch from API if missing
        projects = await api.get<any[]>('/projects');
        queryClient.setQueryData(['projects'], projects);
      }
      
      const target = args.project_name.toLowerCase();
      const match = projects?.find(p => p.name.toLowerCase().includes(target) || p.client_name?.toLowerCase().includes(target));
      
      if (!match) {
        return { toolName, resultData: { error: `No project found matching '${args.project_name}' in the database.` } };
      }
      return { toolName, resultData: match };
    } catch (err) {
      return { toolName, resultData: { error: "Failed to read database." } };
    }
  }

  if (toolName === 'list_all_projects') {
    try {
      // 1. Try local cache first
      let projects = queryClient.getQueryData<any[]>(['projects']);
      if (!projects || projects.length === 0) {
        // 2. Fetch from API if missing
        projects = await api.get<any[]>('/projects');
        queryClient.setQueryData(['projects'], projects);
      }
      
      if (!projects || projects.length === 0) {
        return { toolName, resultData: { message: "There are no active projects found in the database." } };
      }
      
      // Map to a simpler format to save AI tokens
      const compactProjects = projects.map(p => ({
        name: p.name,
        client: p.client_name || 'Internal',
        status: p.status || 'Active',
      }));
      
      return { toolName, resultData: compactProjects };
    } catch (err) {
      return { toolName, resultData: { error: "Failed to read database for projects." } };
    }
  }

  if (toolName === 'get_employee_status') {
    try {
      // Try to load the manager summary
      const summary = await api.get<any>('/manager/summary');
      queryClient.setQueryData(['manager', 'summary'], summary);
      
      const target = args.employee_name.toLowerCase();
      const match = summary.team_hours?.find((t: any) => t.name.toLowerCase().includes(target));
      
      if (!match) {
        return { toolName, resultData: { error: `Employee '${args.employee_name}' not found in your team database.` } };
      }
      return { toolName, resultData: match };
    } catch (err) {
      return { toolName, resultData: { error: "Failed to access team database. Ensure you have manager permissions." } };
    }
  }

  if (toolName === 'prepare_reminders') {
    try {
      // Fetch team to see who needs reminding
      const summary = await api.get<any>('/manager/summary');
      
      // Find stragglers (employees with less than 20 hours or status != submitted)
      const stragglers = summary.team_hours
        ?.filter((t: any) => t.hours < 40) // Simplified logic
        .map((t: any) => ({
          id: t.employee_id || Math.random().toString(),
          name: t.name,
          hours: t.hours,
          target: 40
        })) || [];
        
      if (stragglers.length === 0) {
        return { toolName, resultData: { message: "Everyone has completed their hours. No reminders needed." } };
      }

      // Tell the system to pause and render a preview UI
      return {
        toolName,
        needsPreview: true,
        previewData: {
          title: 'Confirm Reminders',
          description: `You are about to send a reminder to the following ${stragglers.length} team members.`,
          users: stragglers,
          actionLabel: 'Send Reminders'
        },
        previewAction: 'CONFIRM_SEND_REMINDERS',
        // Send a temporary "waiting" state back to the chat so it knows we paused
        resultData: { status: "WAITING_FOR_USER_CONFIRMATION" }
      };
      
    } catch (err) {
      return { toolName, resultData: { error: "Failed to fetch team data for reminders." } };
    }
  }

  return { toolName, resultData: { error: "Unknown tool call." } };
}
