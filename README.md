# Fruit Vendor Billing App
**Live app:** https://chinmaygupta-prog.github.io/fruit-billing/

A simple phone-first web app that works out bills for a fruit stall.

## Who it's for
One fruit vendor, using a phone at the stall.

## Features
1. Fruit list: add, edit or delete fruits with a price (per kg or per piece)
2. New bill: tap a fruit, enter weight or quantity; prices worked out automatically
3. Bill total with an optional discount (₹)
4. Save the bill, then print it or save it as a PDF
5. Today's sales: number of bills and total ₹

## Rules
- Money in ₹, total rounded to the nearest rupee
- Weight in kg with decimals (0.5 = half a kg)
- Empty, zero or negative values are not allowed
- Data is saved in the browser (localStorage) on this device only

## Tech
HTML, CSS, JavaScript (no framework). Hosted on GitHub Pages.
