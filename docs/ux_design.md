# HomeSplit — UX Specification

## Design Direction

### Theme
- **Dark mode fintech-inspired** — backgrounds use layered dark grays (#0A0A0A base, #111111 cards, #1A1A1A elevated surfaces)
- Never pure black; never pure white text — use #F5F5F5 for primary text, #A1A1AA for secondary text

### Color Palette
- **Primary**: Electric Violet `#7C3AED`
- **Accent**: Hot Pink `#EC4899`
- **Positive/Owed**: Emerald `#10B981`
- **Negative/Owing**: Rose `#F43F5E`
- **Category colors**: Food `#F59E0B`, Groceries `#10B981`, Utilities `#3B82F6`, Rent `#8B5CF6`, Entertainment `#EC4899`, Transportation `#06B6D4`, Other `#6B7280`
- Gradient buttons: `[#7C3AED, #EC4899]`

### Typography
- **Display/Heading**: `Outfit` (Google Font) — bold, modern geometric sans
- **Body**: `Inter` (Google Font) — clean readability
- Scale: Display 32px → Heading 22px → Subheading 18px → Body 16px → Caption 13px

### Backgrounds
- Base: solid `#0A0A0A`
- Cards: `#111111` with 1px border `rgba(255,255,255,0.06)`, border-radius 16px
- Subtle violet radial gradient glow behind balance summary area on Dashboard

---

## Screens

### 1. Welcome Screen (`app/index.tsx`)
- **Purpose**: App entry / onboarding gate. If onboarding is complete (checked via AsyncStorage flag), redirect to tabs/home.
- **Layout**:
  - Centered content, full-screen dark gradient background (#0A0A0A → #1A1A1A)
  - App logo/icon at top (a simple house + split icon using Expo vector icons, tinted violet)
  - App name "HomeSplit" in Outfit 36px bold, white
  - Tagline "Split expenses. Stay fair." in Inter 16px, #A1A1AA
  - Large gradient button "Get Started" at bottom third
- **Actions**: Tap "Get Started" → push to Name Input screen

### 2. Name Input Screen (`app/onboarding/name.tsx`)
- **Purpose**: Collect current user's name
- **Layout**:
  - Back arrow top-left (pops to Welcome)
  - Heading: "What's your name?" Outfit 28px
  - Single floating-label text input, auto-focused, violet underline on focus
  - "Continue" gradient button at bottom, disabled until name ≥ 2 chars
- **Actions**: Tap "Continue" → push to Household Setup screen

### 3. Household Setup Screen (`app/onboarding/household.tsx`)
- **Purpose**: Add household members (current user is already included)
- **Layout**:
  - Back arrow top-left
  - Heading: "Add Household Members" Outfit 24px
  - Subtext: "You're already in! Add others below." #A1A1AA
  - Current user shown as a non-removable chip/tag with checkmark
  - Text input + "Add" icon button row to add members by name
  - List of added members as removable chips (tap X to remove)
  - Minimum 1 additional member required to proceed
  - "Done" gradient button at bottom, disabled until ≥ 2 total members
- **Actions**: Tap "Done" → saves household data + pre-populated sample data to AsyncStorage, sets onboarding complete flag. App state updates; the layout switches to the authenticated/onboarded tab group.

### 4. Dashboard / Home Screen (`app/tabs/home.tsx`)
- **Purpose**: Overview of balances and recent activity
- **Layout**:
  - **Header area**: "HomeSplit" title left-aligned Outfit 22px, current user avatar circle (first letter, violet bg) + name right-aligned
  - **Balance Summary Section** (subtle violet radial glow behind):
    - Two summary cards side by side:
      - "You Owe" card — amount in Rose #F43F5E, icon arrow-up-right
      - "You're Owed" card — amount in Emerald #10B981, icon arrow-down-left
    - Below: horizontal scrollable chips showing net balance per other member (green if they owe you, red if you owe them, with member initial avatar)
  - **Quick Action**: Floating or inline gradient button "+ Add Expense" — prominent, centered
  - **Recent Expenses**: Section heading "Recent Activity" with "See All" link
    - Last 5 expenses as compact list items: category icon (colored circle), description, amount, payer name, relative date
    - Each item tappable → push to Expense Detail
  - **Bottom Tab Bar**: 4 tabs
- **Actions**:
  - Tap "+ Add Expense" → push to Add Expense screen
  - Tap "See All" → switch to Expenses tab
  - Tap expense item → push to Expense Detail screen
  - Tap member balance chip → switch to Balances tab

### 5. Add Expense Screen (`app/add-expense.tsx`)
- **Purpose**: Create a new shared expense
- **Layout** (full-screen stack, not a tab):
  - Header: "Add Expense" with X close button top-right
  - **Amount input**: Large centered numeric input, Outfit 40px, with $ prefix. Tap to show keyboard.
  - **Description input**: Floating label text input below amount
  - **Category selector**: Horizontal scrollable row of category pills (icon + label), selected pill gets violet bg. Categories: Food & Dining, Groceries, Utilities, Rent, Entertainment, Transportation, Other
  - **Paid by**: Dropdown/selector showing all household members, defaults to current user. Tap opens bottom sheet with member list.
  - **Split among**: Section heading "Split equally among". Checkboxes for each member, all checked by default. At least 2 must be selected.
  - **Split preview**: Card showing "Each person pays: $X.XX" with list of selected members and their share. Updates live as checkboxes toggle.
  - **"Add Expense" gradient button** at bottom. Disabled if amount=0 or description empty or <2 members selected.
- **Validation**: Amount must be > 0, description required (min 1 char), at least 2 split members
- **Actions**: Tap "Add Expense" → saves to AsyncStorage, shows success haptic + brief toast, pops back to previous screen. Tap X → pops back (confirm discard if form dirty).

### 6. Expense Detail Screen (`app/expense/[id]/index.tsx`)
- **Purpose**: View details of a single expense
- **Layout**:
  - Header with back arrow and "Delete" text button (red) top-right
  - Category icon large centered with colored circle bg
  - Description in Outfit 24px
  - Amount in Outfit 32px bold
  - Date in caption text
  - Card: "Paid by [Name]" with avatar
  - Card: "Split between" — list of members with their share amount
  - Delete confirmation via alert dialog
- **Actions**: Back → pop. Delete → confirm dialog → removes from storage, pops back.

### 7. Expenses History Screen (`app/tabs/expenses.tsx`)
- **Purpose**: Full list of all expenses
- **Layout**:
  - Header: "Expenses" Outfit 24px
  - Filter row: horizontal scrollable category filter chips ("All" + each category). Tap to filter.
  - Expense list grouped by date ("Today", "Yesterday", "Mon, Jan 6", etc.)
  - Each item: category color dot, description, amount (bold), "Paid by [Name]", date
  - Empty state if no expenses: illustration placeholder + "No expenses yet" + "Add one" button
- **Actions**: Tap item → push to Expense Detail. Tap filter chip → filters list.

### 8. Balances Screen (`app/tabs/balances.tsx`)
- **Purpose**: Detailed who-owes-whom breakdown
- **Layout**:
  - Header: "Balances" Outfit 24px
  - **Net balance card for current user**: "Your net balance" with total amount (green if positive/owed, red if negative/owing)
  - **Per-person cards**: One card per other household member:
    - Member avatar (initial circle) + name
    - Net balance: "[Name] owes you $X" (green) or "You owe [Name] $X" (red) or "Settled up" (gray)
    - Subtle progress-bar style indicator of balance magnitude
  - Cards sorted: largest debts first
- **Actions**: Tap a person card → push to Settle Up screen pre-filled with that person

### 9. Settle Up Screen (`app/settle-up.tsx`)
- **Purpose**: Record a settlement payment between two members
- **Layout** (full-screen stack):
  - Header: "Settle Up" with X close button
  - **From selector**: "Who is paying?" — dropdown of members, defaults to current user
  - **To selector**: "Paying to?" — dropdown of members (excluding selected payer). Pre-filled if navigated from Balances.
  - **Amount**: Pre-filled with outstanding balance between the two. Editable.
  - **Note**: Optional text input for note
  - **Summary card**: "[Payer] pays [Payee] $X.XX"
  - **"Mark as Settled" gradient button** at bottom
  - Validation: payer ≠ payee, amount > 0
- **Actions**: Tap "Mark as Settled" → saves settlement to AsyncStorage, success haptic + toast, pops back.

### 10. Settings Screen (`app/settings.tsx`)
- **Purpose**: Manage household and app settings, reset data
- **Layout** (full-screen stack, accessed from gear icon on Dashboard header):
  - Header: "Settings" with back arrow
  - Section: "Household" — list of members, option to add/remove
  - Section: "Data" — "Reset All Data" destructive button (red) with confirmation dialog
  - Section: "About" — app version, credits
- **Actions**: Reset data → clears AsyncStorage, app state resets to onboarding flow.

---

## Navigation

### Structure

```
app/
├── _layout.tsx              # Root layout: loads fonts, wraps AppProvider context, checks onboarding state
│                             # If not onboarded → renders Stack for onboarding routes
│                             # If onboarded → <Redirect href="/tabs/home" />
├── index.tsx                 # Welcome screen (entry point when not onboarded)
├── onboarding/
│   ├── _layout.tsx           # Stack layout for onboarding
│   ├── name.tsx              # Name input
│   └── household.tsx         # Household setup
├── tabs/
│   ├── _layout.tsx           # <Tabs> layout with 4 tabs. Guard: if not onboarded, <Redirect href="/" />
│   ├── home.tsx              # Dashboard (tab 1: icon=home, label=Home)
│   ├── expenses.tsx          # Expenses History (tab 2: icon=receipt, label=Expenses)
│   ├── balances.tsx          # Balances (tab 3: icon=wallet, label=Balances)
│   └── settle.tsx            # Settle Up landing (tab 4: icon=handshake, label=Settle)
├── add-expense.tsx           # Add Expense (stack, outside tabs)
├── expense/
│   └── [id]/
│       └── index.tsx         # Expense Detail (stack, outside tabs)
├── settle-up.tsx             # Settle Up form (stack, outside tabs)
└── settings.tsx              # Settings (stack, outside tabs)
```

### Tab Bar
- 4 tabs exactly: Home, Expenses, Balances, Settle
- Tab bar style: dark bg #111111, violet active icon+label, gray inactive
- Settle tab shows the settlement history list; the actual "Settle Up" form is at `/settle-up.tsx` (outside tabs)

### Onboarding Flow
- `index.tsx` (Welcome) → push `onboarding/name` → push `onboarding/household` → on completion, onboarding flag set in AsyncStorage, AppProvider state updates, root layout switches to tabs group via `<Redirect>`

### Stack Screens (outside tabs)
- Add Expense: presented as modal (slide-up), X to close
- Expense Detail: standard push from right
- Settle Up: presented as modal (slide-up)
- Settings: standard push from right

---

## Animation & Motion

- **Screen transitions**: Tabs use cross-fade. Stack screens use slide-from-right. Modals (Add Expense, Settle Up) use slide-from-bottom.
- **Button press**: scale(0.97) spring animation + haptic on iOS/Android (skip on web)
- **List items**: staggered fade-in on mount (50ms delay per item)
- **Balance cards**: subtle scale-in animation on Dashboard mount
- **Amount input**: number animates/counts up when changed
- **Toast notifications**: slide-in from top, auto-dismiss 2s
- **Category pills**: spring scale on selection
- **Loading**: skeleton shimmer for any async data load from AsyncStorage
- **Respect reduced motion**: check `AccessibilityInfo` and disable animations accordingly

---

## Component Standards

- **Buttons**: Gradient fill `[#7C3AED, #EC4899]`, 50px height, border-radius 14px, press animation, disabled state at 40% opacity
- **Inputs**: Dark bg #1A1A1A, 1px border #333, floating labels in #A1A1AA, focus border violet, error state with shake + red border
- **Cards**: bg #111111, border 1px rgba(255,255,255,0.06), border-radius 16px, padding 16px
- **Chips/Pills**: bg #1A1A1A, border-radius 20px, selected: bg violet, text white
- **Avatars**: 36px circles with member initial, each member gets a consistent color from palette
- **Lists**: FlatList with staggered entry animation. Empty states with icon + message + CTA button.
- **Spacing**: 8pt grid throughout. Screen horizontal padding 20px.
- **Accessibility**: contrast ≥ 4.5:1, touch targets 44pt+, all interactive elements have accessibilityLabel

---

## Pre-populated Sample Data

On completing onboarding (household setup), the app seeds AsyncStorage with:

**Members**: Alex (current user, id: m1), Jordan (id: m2), Sam (id: m3), Riley (id: m4)

**Expenses** (10 items, dates spanning last 14 days):
1. Alex paid $120 "Weekly Groceries" — Groceries — split 4 ways — 13 days ago
2. Jordan paid $450 "January Rent" — Rent — split 4 ways — 12 days ago
3. Sam paid $45 "Thai Dinner" — Food & Dining — split with Alex, Sam, Riley (3 ways) — 10 days ago
4. Riley paid $80 "Electric Bill" — Utilities — split 4 ways — 9 days ago
5. Alex paid $35 "Netflix + Spotify" — Entertainment — split 4 ways — 8 days ago
6. Jordan paid $28 "Uber to Airport" — Transportation — split with Jordan, Alex (2 ways) — 7 days ago
7. Sam paid $65 "Household Supplies" — Groceries — split 4 ways — 5 days ago
8. Riley paid $52 "Pizza Night" — Food & Dining — split 4 ways — 3 days ago
9. Alex paid $15 "Coffee Run" — Food & Dining — split with Alex, Jordan (2 ways) — 2 days ago
10. Jordan paid $200 "Internet Bill" — Utilities — split 4 ways — 1 day ago

**Settlements**: None initially (all balances are unsettled)

The Settle tab shows settlement history (empty initially with "No settlements yet" empty state).