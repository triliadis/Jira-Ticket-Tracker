import { useEffect, useState } from 'react'
import { JiraTicket } from './types'
import { Search, ExternalLink, Calendar, CheckCircle2, Settings, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

function App() {
  const [tickets, setTickets] = useState<JiraTicket[]>([])
  const [search, setSearch] = useState('')
  const [onlyAssignedToMe, setOnlyAssignedToMe] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [username, setUsername] = useState('')
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})

  useEffect(() => {
    // Load tickets and username from storage
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['jira_tickets', 'jira_username'], (result) => {
        if (result.jira_tickets) {
          setTickets(result.jira_tickets)
        }
        if (result.jira_username) {
          setUsername(result.jira_username)
        }
      })
    } else {
      // Mock data for dev
      setTickets([
        { id: '1001', key: 'PB2B-23087', title: 'Fix login bug', assignee: 'Tiliadis', url: '#', visitedAt: Date.now() },
        { id: '1002', key: 'PB2B-23088', title: 'Update dependencies', assignee: 'John Doe', url: '#', visitedAt: Date.now() - 86400000 }
      ])
      setUsername('Tiliadis')
    }
  }, [])

  const handleUsernameChange = (newUsername: string) => {
    setUsername(newUsername)
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ jira_username: newUsername })
    }
  }

  const deleteTicket = (key: string) => {
    const updatedTickets = tickets.filter(t => t.key !== key)
    setTickets(updatedTickets)
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ jira_tickets: updatedTickets })
    }
  }

  const toggleSection = (title: string) => {
    setCollapsedSections(prev => ({
      ...prev,
      [title]: !prev[title]
    }))
  }

  const filteredTickets = tickets
    .filter(t => 
      (t.key.toLowerCase().includes(search.toLowerCase()) || t.title.toLowerCase().includes(search.toLowerCase())) &&
      (!onlyAssignedToMe || (t.assignee && t.assignee.toLowerCase().includes(username.toLowerCase())))
    )
    .sort((a, b) => b.visitedAt - a.visitedAt)

  // Grouping Logic
  type TicketGroup = {
    title: string;
    tickets: JiraTicket[];
  };

  const groupedTickets: TicketGroup[] = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  filteredTickets.forEach(ticket => {
    const ticketDate = new Date(ticket.visitedAt);
    ticketDate.setHours(0, 0, 0, 0);
    
    let groupTitle = '';
    
    if (ticketDate.getTime() >= oneWeekAgo.getTime()) {
      // This week: Group by Day
      const diffDays = Math.floor((now.getTime() - ticketDate.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays === 0) groupTitle = 'Today';
      else if (diffDays === 1) groupTitle = 'Yesterday';
      else groupTitle = ticketDate.toLocaleDateString(undefined, { weekday: 'long' });
    } else {
      // Older: Group by Week
      const startOfWeek = new Date(ticketDate);
      startOfWeek.setDate(ticketDate.getDate() - ticketDate.getDay() + (ticketDate.getDay() === 0 ? -6 : 1)); // Monday
      groupTitle = `Week of ${startOfWeek.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }

    const existingGroup = groupedTickets.find(g => g.title === groupTitle);
    if (existingGroup) {
      existingGroup.tickets.push(ticket);
    } else {
      groupedTickets.push({ title: groupTitle, tickets: [ticket] });
    }
  });

  return (
    <div className="w-[400px] h-[500px] bg-slate-50 flex flex-col font-sans text-slate-900">
      <header className="bg-blue-600 text-white p-4 shadow-md flex justify-between items-center shrink-0">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <CheckCircle2 size={24} />
          Jira Tracker
        </h1>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-1 hover:bg-blue-700 rounded-full transition-colors"
          title="Settings"
        >
          <Settings size={20} />
        </button>
      </header>
      
      <div className="p-4 space-y-4 flex-1 overflow-hidden flex flex-col">
        {showSettings && (
          <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 animate-in fade-in slide-in-from-top-2 shrink-0">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Your Jira Name (for filtering)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => handleUsernameChange(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full px-3 py-2 rounded border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        )}
        <div className="relative shrink-0">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search tickets..." 
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer shrink-0">
          <input 
            type="checkbox" 
            checked={onlyAssignedToMe}
            onChange={(e) => setOnlyAssignedToMe(e.target.checked)}
            className="rounded text-blue-600 focus:ring-blue-500"
          />
          Show only assigned to me
        </label>

        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {groupedTickets.map(group => {
            const isCollapsed = collapsedSections[group.title]
            return (
              <div key={group.title} className="space-y-2">
                <button 
                  onClick={() => toggleSection(group.title)}
                  className="w-full flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 px-1 border-b border-slate-200 pb-1 hover:text-slate-600 transition-colors"
                >
                  {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  {group.title}
                  <span className="ml-auto bg-slate-100 px-1.5 py-0.5 rounded-full text-[10px] text-slate-500">
                    {group.tickets.length}
                  </span>
                </button>
                {!isCollapsed && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    {group.tickets.map(ticket => (
                      <div key={ticket.key} className="bg-white p-3 rounded-lg shadow-sm border border-slate-100 hover:shadow-md transition-shadow group">
                        <div className="flex justify-between items-start">
                          <a href={ticket.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-semibold hover:underline flex items-center gap-1">
                            {ticket.key} <ExternalLink size={12} />
                          </a>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Calendar size={12} />
                              {new Date(ticket.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <button 
                              onClick={() => deleteTicket(ticket.key)}
                              className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                              title="Delete ticket"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="font-medium text-slate-800 break-words line-clamp-2">{ticket.title}</div>
                        {ticket.assignee && (
                          <div className="text-xs text-slate-500 mt-1">
                            Assignee: <span className="font-medium bg-slate-100 px-1 py-0.5 rounded">{ticket.assignee}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          {filteredTickets.length === 0 && (
            <div className="text-center text-slate-400 py-8">
              No tickets found
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
