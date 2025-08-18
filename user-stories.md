# User Stories - Community Tool Sharing App

## Authentication & Account Management

### US-001: User Registration

**As a** new user  
**I want to** create an account with my email and password  
**So that** I can access the tool sharing platform

**Acceptance Criteria:**

- User can register with email, password, and basic profile information
- Email verification is required before account activation
- User receives welcome email with platform guidelines
- Profile includes name, location, and optional bio

### US-002: User Sign In

**As a** registered user  
**I want to** sign in to my account  
**So that** I can access my tools, messages, and borrowing history

**Acceptance Criteria:**

- User can sign in with email and password
- "Remember me" option for persistent login
- Password reset functionality available
- Account lockout after multiple failed attempts

### US-003: Profile Management

**As a** user  
**I want to** update my profile information  
**So that** other users can learn about me and my location for tool exchanges

**Acceptance Criteria:**

- User can edit name, bio, location, and contact preferences
- Profile photo upload capability
- Privacy settings for profile visibility
- Location helps with local tool discovery

## Tool Discovery & Browsing

### US-004: Browse Tool Categories

**As a** user  
**I want to** browse tools organized by categories  
**So that** I can easily find the type of tool I need

**Acceptance Criteria:**

- Tools organized in categories (Power Tools, Garden Tools, Hand Tools, etc.)
- Visual category navigation with icons
- Tool count displayed per category
- Subcategory filtering available

### US-005: Search Tools

**As a** user  
**I want to** search for specific tools by name, brand, or description  
**So that** I can quickly find exactly what I need

**Acceptance Criteria:**

- Search bar with autocomplete suggestions
- Filter results by location, availability, and condition
- Sort results by distance, rating, or date added
- Save search preferences for future use

### US-006: View Tool Details

**As a** user  
**I want to** view detailed information about a tool  
**So that** I can decide if it meets my needs before requesting to borrow

**Acceptance Criteria:**

- Tool photos, description, brand, model, and condition
- Owner's profile and rating
- Availability calendar
- Usage instructions and safety notes
- Previous borrower reviews

## Tool Management (Owner Perspective)

### US-007: Add Tools to Shed

**As a** tool owner  
**I want to** add my tools to my digital shed  
**So that** community members can discover and borrow them

**Acceptance Criteria:**

- Upload multiple photos of the tool
- Add detailed description, brand, model, and condition
- Set availability preferences and borrowing rules
- Categorize tool appropriately
- Set lending preferences (local only, deposit required, etc.)

### US-008: Manage Tool Availability

**As a** tool owner  
**I want to** control when my tools are available for borrowing  
**So that** I can manage my lending schedule

**Acceptance Criteria:**

- Quick toggle to make tools temporarily unavailable
- Automatic notifications when tools become available

### US-009: Track Borrowed Tools

**As a** tool owner  
**I want to** see who has borrowed my tools  
**So that** I can keep track of my inventory

**Acceptance Criteria:**

- Dashboard showing currently borrowed tools
- Borrower contact information and notes about lending agreement
- Send return reminders to borrowers
- History of all past loans
- Rate borrowers after tool return

### US-010: Edit Tool Information

**As a** tool owner  
**I want to** update my tool listings  
**So that** information stays current and accurate

**Acceptance Criteria:**

- Edit all tool details including photos
- Update condition and availability
- Archive tools no longer available for lending
- Bulk edit multiple tools at once

## Messaging & Communication

### US-011: Message Tool Owners

**As a** potential borrower  
**I want to** send private messages to tool owners  
**So that** I can negotiate borrowing terms and arrange pickup

**Acceptance Criteria:**

- Send initial borrowing request with proposed dates
- Real-time messaging interface
- Share contact information when both parties agree
- Message templates for common requests
- Photo sharing for damage reports or questions

### US-012: Respond to Borrowing Requests

**As a** tool owner  
**I want to** respond to borrowing requests  
**So that** I can approve or decline loans and arrange details

**Acceptance Criteria:**

- Notification of new borrowing requests
- Quick approve/decline options
- Negotiate pickup/return times and locations
- Set borrowing terms and conditions
- Request security deposit if needed

### US-013: Message Management

**As a** user  
**I want to** organize my messages  
**So that** I can keep track of multiple tool negotiations

**Acceptance Criteria:**

- Inbox with conversation threads
- Mark messages as read/unread
- Search message history
- Archive completed conversations
- Block users if necessary

## Tool Requests

### US-014: Post Tool Requests

**As a** user  
**I want to** post requests for tools I can't find in the catalog  
**So that** community members with those tools can contact me

**Acceptance Criteria:**

- Create request with tool description and needed dates
- Add photos or specifications if helpful
- Set maximum distance willing to travel
- Specify if willing to pay rental fee
- Set request expiration date

### US-015: Browse Tool Requests

**As a** tool owner  
**I want to** see requests for tools I might have  
**So that** I can offer my tools to people who need them

**Acceptance Criteria:**

- Browse requests by category and location
- Filter by date needed and distance
- Search requests by tool name or description
- Get notifications for requests matching my tools
- Sort by urgency or date posted

### US-016: Respond to Tool Requests

**As a** tool owner  
**I want to** respond to tool requests  
**So that** I can offer my tools to people who need them

**Acceptance Criteria:**

- Send message offering tool with photos and details
- Propose lending terms and availability
- Negotiate pickup and return arrangements
- Add tool to catalog if not already listed

### US-017: Manage Posted Requests

**As a** requester  
**I want to** manage my tool requests  
**So that** I can update or remove them when no longer needed

**Acceptance Criteria:**

- Edit request details and dates
- Mark request as fulfilled
- Delete requests no longer needed
- Extend request expiration if needed
- View and respond to offers from tool owners

## Notifications & Communication

### US-018: Receive Notifications

**As a** user  
**I want to** receive notifications about important activities  
**So that** I stay informed about my tool sharing activities

**Acceptance Criteria:**

- New messages and borrowing requests
- Tool return reminders and overdue notifications
- New requests matching my tools
- Profile views and tool favorites
- Customizable notification preferences

### US-019: Rate and Review

**As a** user  
**I want to** rate and review other users after transactions  
**So that** the community can build trust and reputation

**Acceptance Criteria:**

- Rate borrowers and lenders (1-5 stars)
- Write optional text reviews
- View ratings before agreeing to transactions
- Report inappropriate behavior
- Dispute resolution process for conflicts

## Dashboard & Overview

### US-020: Personal Dashboard

**As a** user  
**I want to** see an overview of my tool sharing activities  
**So that** I can quickly access important information

**Acceptance Criteria:**

- Currently borrowed and lent tools
- Pending messages and requests
- Upcoming return dates and pickups
- Recent activity feed
- Quick access to frequently used features
