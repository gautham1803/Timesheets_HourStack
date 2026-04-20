# HourStack 🚀

HourStack is a modern, context-aware, role-based timesheet and workforce management system. Designed with a "brutally minimal" visual aesthetic, it packs advanced internal tools—most notably a hybrid NLP AI Assistant for zero-friction interaction.

## 🌟 Unique Features & Technology Stack

### 1. Context-Aware AI Chatbot & Natural Language Processing (NLP)
The crown jewel of HourStack is its floating AI Assistant. It enables users to perform complex timesheet actions using natural language instead of hunting through menus.

**Tech Stack:** `fuse.js` (Fuzzy matching), `Groq API (llama-3.3-70b-versatile)` (AI LLM inference), `@tanstack/react-query` (Zero-API state cache reading), `chrono-node` (NLP Date processing).

* **Hybrid Intent Parsing (The "80/20" Rule)**: 
  * **Phase 1 (The 80%)**: Uses a highly optimized, rule-based regular expression engine (`chatIntents.ts`) to instantly intercept common tasks (e.g., *"log 3h on webilent from 3pm to 4pm for bug fixing"*). It performs text tokenization locally in the browser to extract variables like Project, Time, Task, and Notes without hitting an API. This ensures zero latency and zero cost for daily tasks.
  * **Phase 2 (The 20%)**: If the local regex engine fails to parse an ambiguous or complex prompt, it sets a `_NEEDS_AI_` flag. The system then seamlessly relays the query and the user's React Query context state to the Groq LLaMA 70B API to intelligently interpret the intent.
* **Fuzzy Engine**: Robust matching using `fuse.js` maps typed project shortcuts ("navasoft") to actual database projects ("Navasoft V2 Backend").
* **Proactive Context Alerts**: Background polling processes evaluate the user's weekly hour targets and pending approvals. It generates "Smart Chips" (e.g., *"📋 Submit Week"*) and unread badges warning of hour shortages on Fridays automatically.

### 2. Dynamic Role-Based State Management
HourStack separates concerns strictly for Employees vs. Managers while staying in a single, snappy SPA.

**Tech Stack:** `react-router-dom` (Routing), `@tanstack/react-query` (Global State & Caching), `@auth0/auth0-react` (Identity & JWT).

* **RoleRouter Middleware**: Securely checks the Auth0 JWT token to securely render unique experiences (Employee Dashboard vs. Manager Dashboard) to the `/` root.
* **Zero Prop-Drilling**: Relies on a unified flat cache. When an invoice/timesheet is approved, the navigation badge, dashboard chart, and the chatbot's context all instantly sync without individual API reloading.

### 3. UI/UX: The "Brutally Minimal" Theme Engine
Avoids heavy, bloated UI frameworks in favor of a bespoke, lightweight design system.

**Tech Stack:** `tailwindcss` v4, Native CSS Variables, `@radix-ui/react-*` (Accessibility), `@gsap/react` (Animations), `lucide-react` (Iconography).

* **Advanced Dark Mode (`color-mix`)**: Utilizes CSS Level 4 features `color-mix()` to dynamically generate hover states, overlays, and shadows mathematically from root hex variables, making dark-mode flipping pixel-perfect.
* **Spatial Animations**: Actions panel slide-ups, floating typing indicators, and hover pulses are governed by keyframes tuned with custom cubic-bezier curves mimicking iOS spring inertia.

### 4. Data Visualization & Dynamic PDF Generation
Transforms raw timesheet SQL rows into actionable visual pipelines.

**Tech Stack:** `recharts` (Charting), `date-fns` (Time Math), `html2pdf.js` (Compilation).

* **Intelligent Calendars**: Custom-built `MonthView`, `WeekView`, and `DayView` render SQL time matrices onto a CSS display grid, featuring embedded progress bars to compare hours logged vs target hours.
* **Report Generation**: Managers can clone hidden DOM reports to sequentially render professional, paginated, styled PDF invoices/working timesheets utilizing `html2pdf.js` directly on the client side.

---

## 🛠 Project Structure

* **`/frontend/src/components/chatbot`**: The core AI Assistant UI components (ChatBubble, ChatPanel, Messages).
* **`/frontend/src/lib/chatHandlers.ts` & `chatIntents.ts`**: The NLP parsing logic and execution directives.
* **`/frontend/src/hooks/useChatBot.ts`**: The heart of the NLP routing pipeline that decides between fast Regex evaluation and heavy Groq API LLM processing.
* **`/frontend/src/pages/`**: View layouts split logically between standard usage (`WeeklyView`, `Absence`) and manager administration (`ManagerDashboard`, `TimesheetApprovals`).

## 🚀 Getting Started

1. Set your `VITE_AUTH0_DOMAIN` and `VITE_AUTH0_CLIENT_ID` in your `.env`.
2. Add your Groq API key directly to your environment to enable Phase 2 NLP fallback logic.
3. Run `npm install` followed by `npm run dev` to boot the Vite compiler.
