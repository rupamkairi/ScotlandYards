I'll read the tasklist.md file to understand what screens and features need to be implemented.

Based on the tasklist.md file, here are the screens/pages and features that will be implemented:

## **📱 Screens/Pages to Create**

### **Game Setup Screens**

- **New Game Creation Form** - Configure game settings and players
- **Player Management Interface** - Add/remove players, assign roles
- **Color Selection Screen** - Choose colors for detective players
- **Starting Position Picker** - Select initial positions for all players

### **Main Game Interface**

- **Active Game Screen** - Main gameplay interface with:
  - Current player indicator
  - Move entry form
  - Station picker modal (199 stations)
  - Ticket display boards per player
- **London Map Display** - Interactive board visualization with:
  - Player position markers
  - Transport route highlighting
  - Revelation indicators

### **Game Management Screens**

- **Games List Screen** - Browse and manage existing games
- **Game Review Interface** - Review completed games with:
  - Move timeline display
  - Replay controls (play/pause/next/prev)
  - Round/turn scrubber
  - Game statistics view

### **Security Screens**

- **PIN Entry Screen** - 4-digit PIN authentication
- **Session Management Interface** - Handle 5-minute sessions

## **🎮 Key Features**

### **Core Game Features**

- **Turn-based gameplay** with Mr X vs Detectives (2-6 players)
- **Movement system** using Taxi, Bus, Underground, and Black tickets
- **Revelation system** - Mr X appears at rounds 3, 8, 13, 18, 22
- **Double-move capability** for Mr X
- **Win condition detection** - Catch Mr X or round 22 timeout

### **Security Features**

- **4-digit PIN protection** (1000-9999) for Mr X moves
- **5-minute session tokens** for authenticated access
- **Data visibility controls** - Hide Mr X location from detectives

### **Data Management Features**

- **Auto-save functionality** after every move
- **Game export/import** (JSON/CSV formats)
- **Automatic monthly backups**
- **Save conflict resolution**

### **Interactive Features**

- **Station picker** with 199 London locations
- **Transport type selector** with validation
- **Move validation feedback** system
- **Alert system** for catches, revelations, warnings
- **Game replay functionality** with full timeline

### **UI/UX Features**

- **Dark/light mode support**
- **Loading states and error messaging**
- **Success feedback and help documentation**
- **Responsive design** for mobile devices
- **Accessibility improvements**

The app follows a **7-phase development plan** with **Phase 1 (Foundation)** currently at 65% completion, focusing on type safety and core data structures before moving to game logic, UI components, and final polish.
