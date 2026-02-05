export interface JiraTicket {
  id: string;
  key: string;
  title: string;
  assignee?: string;
  url: string;
  visitedAt: number;
}
