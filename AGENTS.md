colur the# Kanban Project

## Business Requirements

- An MVP of a Kanban style Project Management application as a web app  
- The web app should only have 1 board
- The board has fixed 5 columns that can be renamed  
- Each card has a title and details only
- Drag and drop interface to move cards between columns
- Add a new card to a column; delete an existing card
- No more functionality: no archive, no search/filter. Keep it simple.
- The priority is a slick, professional, gorgeous UI/UX with very simple features
- The app should open with dummy data populated for the single board

## Technical Details

- Implemented as a modern NextJS app, client rendered
- The NextJS app should be created in a subdirectory `frontend`
- Persist the single board in SQLite through Next.js Route Handlers
- Require ThunderID sign-in for the shared board and its API
- Use popular libraries
- As simple as possible but with an elegant UI

## Color Scheme

Use the Midnight palette.

- Deep navy `#101827` for the board background
- Ink navy `#182337` for columns and slate navy `#202e45` for cards and dialogs
- Periwinkle `#92aeff` for primary actions and focus rings
- Soft white `#f0f4ff` for headings and cool gray `#b6c4db` for supporting text
- Slate `#8b9ab5`, lavender `#ae9ce8`, blue `#7ea7fc`, amber `#e5af68`, and mint `#6ec5a3` for the five columns

## Strategy

1. Write plan with success criteria for each phase to be checked off. Include project scaffolding, including .gitignore, and rigorous unit testing.
2. Execute the plan ensuring all critiera are met
3. Carry out extensive integration testing with Playwright or similar, fixing defects
4. Only complete when the MVP is finished and tested, with the server running and ready for the user

## Coding standards

1. Use latest versions of libraries and idiomatic approaches as of today
2. Keep it simple - NEVER over-engineer, ALWAYS simplify, NO unnecessary defensive programming. No extra features - focus on simplicity.
3. Be concise. Keep README minimal. IMPORTANT: no emojis ever
