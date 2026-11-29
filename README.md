# Crescent Care portals (frontend prototype)

Four portals built to `Portals-Functional-Overview.docx`. Frontend only: no backend, database or API.

Run `npm install`, then `npm run dev`, and open the address shown. `npm run build` type-checks and builds.

## Demo sign-ins

| Portal | Address | Username | Password |
|---|---|---|---|
| Member | `/member` | ayesha.khan | Care@1234 |
| HR (company code `MZN-001`) | `/client` | hr.meezantech | Client@1234 |
| Provider | `/provider` | liaquat.desk | Provider@1234 |
| Partner | `/partner` | see below | Partner@1234 |

Partner accounts: `admin@jubilee.example` (partner admin), `reviewer@jubilee.example` (maker),
`viewer@jubilee.example` (read only), `ops@crescentcare.example` (portal administrator),
`former@jubilee.example` (disabled, cannot sign in), `admin@efu.example` (a second insurer).

All data is sample data held in memory. **Refreshing the page resets it.** Sign-in checks run in the
browser and are for the demo only; they are not security.

## Demo story across portals

1. Member: submit a claim in **My Claims**. It also appears in HR **Reports > Submitted Claims**.
2. Use **All portals** (do not refresh), sign in as the Jubilee partner admin, open **Claims** and press **Send them to the portal**.
3. Approve the claim, open it, then use the demo controls to start and confirm payment.
4. Back in the Member portal the claim is now under **Processed** as Paid.

Dashed "Demo control" strips stand in for the claims department, finance system and finance head.

## What is in each portal

- **Member:** Dashboard, Profile, Utilization, My Claims. More: Find care, Cover terms.
- **HR:** Dashboard, Reports, Downloads. More: Employees, Insights, Requests, Invoices.
- **Provider:** Dashboard, Reports, Approval, Bills. More: Eligibility, Rate card, My rating.
- **Partner:** Overview, Claims, Approvals, Bridge funding. More: Analytics, Hospital network, Client groups. Admin: Partners, Users.

"More" pages go beyond the functional overview. Their portfolio figures on the Partner side are static.

## Code layout

```
src/
  styles/    tokens.css (colours, radius, shadows), base, components, shell, pages
  ui/        shared components: Shell, DataTable, kit (cards, modal, tabs...), Charts, sign-in frame
  lib/       formatting, file downloads, in-memory store, demo session
  data/      sample data and business rules (partner.ts holds the claim workflow)
  member/ hr/ provider/ partner/   one folder per portal
```

Each portal has its own accent colour, set by `data-portal` in `styles/tokens.css`. Light and dark themes are both supported.
