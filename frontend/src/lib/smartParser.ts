import * as chrono from 'chrono-node';
import Fuse from 'fuse.js';

export interface ParsedEntry {
  raw: string;
  projectId: string | null;
  projectName: string | null;
  projectColor: string | null;
  taskId: string | null;
  taskName: string | null;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  notes: string;
  confidence: {
    project: 'high' | 'medium' | 'low';
    task: 'high' | 'medium' | 'low';
    duration: 'high' | 'low';
    date: 'high' | 'low';
    timeAssumed: boolean;
  };
}

export function parseSmartEntry(input: string, projects: any[], existingEntries: any[] = []): ParsedEntry[] {
  return input.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => parseSingleEntry(line, projects, existingEntries));
}

function parseSingleEntry(line: string, projects: any[], existingEntries: any[]): ParsedEntry {
  let cleanString = line;
  let durationMins = 0;
  
  // 1. Duration Extraction (e.g. 1.5h, 30m, 2 hours)
  const hrRegex = /(?<!\d:)(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i;
  const minRegex = /(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/i;

  const hrMatch = cleanString.match(hrRegex);
  if (hrMatch) {
    durationMins += parseFloat(hrMatch[1]) * 60;
    cleanString = cleanString.replace(hrMatch[0], ' ');
  }
  
  const minMatch = cleanString.match(minRegex);
  if (minMatch) {
    durationMins += parseFloat(minMatch[1]);
    cleanString = cleanString.replace(minMatch[0], ' ');
  }

  // 2. Date and Time Extraction using Chrono
  const parsedDates = chrono.parse(cleanString);
  let dateObj = new Date();
  let startTime = "09:00";
  let endTime = "";
  let dateConf: 'high' | 'low' = 'low';

  if (parsedDates && parsedDates.length > 0) {
    const p = parsedDates[0];
    dateObj = p.start.date();
    dateConf = 'high';
    cleanString = cleanString.replace(p.text, ' ');
    startTime = ''; // reset so we can determine if chrono found it

    if (p.start.isCertain('hour')) {
      const h = p.start.get('hour');
      const m = p.start.get('minute') || 0;
      startTime = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

      if (p.end && p.end.isCertain('hour')) {
        const eh = p.end.get('hour');
        const em = p.end.get('minute') || 0;
        endTime = `${eh.toString().padStart(2, '0')}:${em.toString().padStart(2, '0')}`;
        
        if (durationMins === 0) {
          const startMins = h * 60 + m;
          const endMins = eh * 60 + em;
          let diff = endMins - startMins;
          if (diff < 0) diff += 24 * 60;
          durationMins = diff;
        }
      }
    }
  }

  const durationConf: 'high' | 'low' = durationMins > 0 ? 'high' : 'low';
  if (durationMins === 0) durationMins = 60; // Default fallback to 1 hour

  // To ISO date format
  const dateStr = dateObj.toLocaleDateString('en-CA'); // YYYY-MM-DD local
  let timeAssumed = false;

  if (!startTime) {
    timeAssumed = true;
    startTime = "09:00";
    
    // Secondary heuristic: use end time of the last existing entry for this day
    if (existingEntries && existingEntries.length > 0) {
      const dayEntries = existingEntries.filter((e: any) => e.date === dateStr);
      if (dayEntries.length > 0) {
        // Sort by end time
        dayEntries.sort((a, b) => a.end_time.localeCompare(b.end_time));
        const last = dayEntries[dayEntries.length - 1];
        startTime = last.end_time.substring(0, 5); // e.g. "11:30"
      }
    }
  }

  if (!endTime) {
    const [sh, sm] = startTime.split(':').map(Number);
    const ems = (sh * 60) + sm + durationMins;
    const eh = Math.floor(ems / 60) % 24;
    const emm = Math.floor(ems % 60);
    endTime = `${eh.toString().padStart(2, '0')}:${emm.toString().padStart(2, '0')}`;
  }

  // 3. Task Fuzzy Matching
  const allTasks = projects.flatMap(p => (p.tasks || []).map((t: any) => ({ ...t, project: p })));
  
  const taskFuse = new Fuse(allTasks, {
    keys: ['name'],
    threshold: 0.4,
    includeScore: true,
  });

  const words = cleanString.trim().split(/\s+/).filter(w => w.length > 1);
  let bestTask = null;
  let bestTaskScore = 1;
  let matchedTaskQuery = "";

  for (let i = 0; i < words.length; i++) {
    for (let j = 1; j <= 4 && i + j <= words.length; j++) {
      const query = words.slice(i, i + j).join(' ');
      const results = taskFuse.search(query);
      if (results.length > 0 && results[0].score !== undefined && results[0].score < bestTaskScore) {
        bestTaskScore = results[0].score;
        bestTask = results[0].item;
        matchedTaskQuery = query;
      }
    }
  }

  let taskConf: 'high' | 'medium' | 'low' = 'low';
  if (bestTask) {
    if (bestTaskScore <= 0.2) taskConf = 'high';
    else if (bestTaskScore <= 0.4) taskConf = 'medium';
    
    const re = new RegExp(matchedTaskQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i');
    cleanString = cleanString.replace(re, ' ');
  }

  // 4. Project Fuzzy Matching
  const projFuse = new Fuse(projects, {
    keys: ['name'],
    threshold: 0.4,
    includeScore: true,
  });

  let bestProject = bestTask ? bestTask.project : null;
  let bestProjScore = bestTask ? 0 : 1;
  let matchedProjQuery = "";
  
  // Only explicitly match project if task didn't confidently give us one
  if (!bestProject || taskConf === 'low') {
    const projWords = cleanString.trim().split(/\s+/).filter(w => w.length > 1);
    for (let i = 0; i < projWords.length; i++) {
      for (let j = 1; j <= 4 && i + j <= projWords.length; j++) {
        const query = projWords.slice(i, i + j).join(' ');
        const results = projFuse.search(query);
        if (results.length > 0 && results[0].score !== undefined && results[0].score < bestProjScore) {
          bestProjScore = results[0].score;
          bestProject = results[0].item;
          matchedProjQuery = query;
        }
      }
    }
  }

  let projConf: 'high' | 'medium' | 'low' = 'low';
  if (bestProject) {
    if (bestProjScore <= 0.2) projConf = 'high';
    else if (bestProjScore <= 0.4) projConf = 'medium';
    
    if (matchedProjQuery) {
      const re = new RegExp(matchedProjQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i');
      cleanString = cleanString.replace(re, ' ');
    }
  }

  // Auto-assign first task if project matches but task doesn't
  if (bestProject && !bestTask) {
    if (bestProject.tasks && bestProject.tasks.length > 0) {
      bestTask = bestProject.tasks[0];
      taskConf = 'low'; // Low confidence since we just took the first one
    }
  }

  // 5. Notes Cleanup
  // As per requirement, we completely remove the remaining string auto-assignment to notes.
  // The notes will explicitly begin empty. The user can type into the distinct notes field later.
  const notes = "";

  return {
    raw: line,
    projectId: bestProject?.id || null,
    projectName: bestProject?.name || null,
    projectColor: bestProject?.color || null,
    taskId: bestTask?.id || null,
    taskName: bestTask?.name || null,
    date: dateStr,
    startTime,
    endTime,
    durationMinutes: durationMins,
    notes,
    confidence: {
      project: projConf,
      task: taskConf,
      duration: durationConf,
      date: dateConf,
      timeAssumed,
    }
  };
}
