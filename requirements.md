# TireFlow Operations — Product Requirements

## Product
A premium internal order-management workspace for an online tire and wheel retailer. The experience prioritizes fast operational scanning, clear inventory risk, and confident order handling.

## Core views
- Dashboard: KPIs, sales overview, order status distribution, recent orders, low inventory, top products, recent activity.
- Orders: searchable/filterable operational order queue with status updates and detail drawer.
- Products: searchable inventory catalogue with stock risk indicators and add-product action.
- Customers: searchable customer directory and lightweight customer profile view.

## Interactions
- Light/dark theme switch persisted in local storage.
- Sidebar navigation switches views without losing application context.
- Search filters the active data set.
- Status filter and one-click order status updates.
- Add product modal validates required fields and updates the local catalogue.
- Order detail drawer exposes customer, line items, payment, totals and activity.
- Toast feedback for meaningful actions.
- Responsive mobile navigation.

## Data behavior
The starter's managed database remains available for future persistence work. This first milestone uses a realistic local seed dataset so the product is immediately demonstrable in Preview; calculated KPIs derive from the seed orders/products rather than disconnected decorative numbers.
