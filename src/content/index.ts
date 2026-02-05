import { JiraTicket } from "../types";



function scrapeTicketDetails(): JiraTicket | null {
  // Verify we are on a ticket page
  const path = window.location.pathname;
  if (!path.includes('/browse/')) return null;

  const keyMatch = path.match(/\/browse\/([A-Z0-9]+-\d+)/);
  const key = keyMatch ? keyMatch[1] : document.title.split(']')[0].replace('[', '').trim(); // Fallback to title

  // Try multiple selectors for better robustness
  const titleElement = document.querySelector('h1') || document.querySelector('[data-test-id="issue.views.issue-base.foundation.summary.heading"]');
  const title = titleElement?.textContent || document.title;

  const assigneeElement = 
    document.getElementById('assignee-val') || 
    document.querySelector('[data-test-id="issue.views.issue-base.context.assignee.assignee-picker.button"] span') ||
    document.querySelector('.user-hover');

  const assignee = assigneeElement?.textContent?.trim();

  return {
    id: key,
    key: key,
    title: title || 'Unknown Title',
    assignee: assignee,
    url: window.location.href,
    visitedAt: Date.now()
  };
}

function storeTicket(ticket: JiraTicket) {
  chrome.storage.local.get(['jira_tickets'], (result) => {
    const tickets: JiraTicket[] = result.jira_tickets || [];
    
    // Remove existing entry for this ticket if exists (to update it)
    const filtered = tickets.filter(t => t.key !== ticket.key);
    
    // Add new (updated) ticket to top
    filtered.unshift(ticket);
    
    // Optional limit
    const kept = filtered.slice(0, 500);

    chrome.storage.local.set({ jira_tickets: kept }, () => {
      console.log('Ticket tracked:', ticket);
    });
  });
}

// Run on load
const ticket = scrapeTicketDetails();
if (ticket) {
  storeTicket(ticket);
}

// Watch for URL changes (SPA)
let lastUrl = location.href; 
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    setTimeout(() => {
      const t = scrapeTicketDetails();
      if (t) storeTicket(t);
    }, 2000); // Wait for DOM to update
  }
}).observe(document, {subtree: true, childList: true});
