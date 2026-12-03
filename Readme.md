# Inventory and Order Management System

This is my submission for the Inventory and Order Management task. There are three types of user: admins, wholesalers and customers. Wholesalers manage products and stock, customers place and track orders, and admins manage the users.

I spent most of my time on the backend, security and keeping stock correct. The frontend is basic on purpose.

## Stack

Node.js and Express, PostgreSQL, React (Vite) with React Router, TanStack Query, Axios and Tailwind. For testing I used Jest and Supertest.

I picked PostgreSQL over MongoDB because an order touches several rows at once (products, order items, the order itself), and I wanted real transactions and row locking so stock can't go wrong.

## What each role can do

- **Customer:** browse active products, place orders, see their own orders, cancel their own orders while still pending.
- **Wholesaler:** add products, edit or delete their own products only, change stock, view customers and their order history, update order status.
- **Admin:** same as a wholesaler but on any product, plus creating users and changing roles.

These rules are enforced in the backend. The frontend only hides buttons to keep the UI tidy.

## Running it locally

You need Node 18+, PostgreSQL and Git.

```bash
git clone <repo-url>
cd <repo-folder>
cd backend && npm install
cd ../frontend && npm install
```

Create the database:

```bash
sudo -u postgres psql -c "CREATE DATABASE inventory_db;"
```

Set up the backend config:

```bash
cd backend
cp .env.example .env
```

Then edit `.env` and put in your own Postgres password and a JWT secret. You can generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Create the tables and demo data, then start the server:

```bash
psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/inventory_db" -f src/db/schema.sql
npm run seed
npm run dev
```

Careful: `schema.sql` drops and recreates all tables, so don't run it on a database with data you care about.

The API runs on port 8000. In another terminal, start the frontend:

```bash
cd frontend
cp .env.example .env
npm run dev
```

Open http://localhost:5173. Please keep the frontend on that port, because the backend's CORS setting only allows it.

## Demo logins

These are created by `npm run seed`:

- Admin: admin@example.com / Admin@12345
- Wholesaler: wholesaler@example.com / Wholesaler@12345
- Customer: customer@example.com / Customer@12345

Anyone who registers through the site becomes a customer. Only an admin can make a wholesaler.

## Tests

The tests run against a separate database so they can't wipe the real one:

```bash
sudo -u postgres psql -c "CREATE DATABASE inventory_test;"
cd backend
cp .env.test.example .env.test
npm test
```

They cover login and permissions, product ownership, order rollback, cancelling, and a concurrency test where 10 orders compete for 5 units. Exactly 5 should succeed and stock should end at 0.

## How I stopped stock going wrong

My first thought was to read the stock, check it's enough, then update it. That breaks when two people order the last item at the same time: both read "1 left", both pass the check, and I've sold two.

So the check and the update happen in one SQL statement:

```sql
UPDATE products
   SET stock_quantity = stock_quantity - $1
 WHERE id = $2 AND is_active = true AND stock_quantity >= $1
RETURNING price;
```

Postgres locks the row during the update, so the second order waits and then sees the lower stock. If no row comes back, the order fails with a 409.

A few other things go with this:

- The whole order is one transaction, so if the third item is out of stock, the first two are put back.
- I lock products in ascending id order, so two orders can't end up waiting on each other (deadlock).
- The table has `CHECK (stock_quantity >= 0)` as a last safety net.
- Wholesalers change stock by an amount (+10, -3), not by typing a new total, so they can't overwrite an order that just came in.
- Cancelling locks the order row first, so double-clicking cancel can't return stock twice.

Every stock change is also saved in a `stock_movements` table, so you can see who changed what.

## Security

- Passwords are hashed with bcrypt and never sent back in responses.
- JWTs expire after 1 hour. Login gives the same error for a wrong email and a wrong password.
- Roles are checked on every route. Registration can't set a role.
- A wholesaler can't edit another wholesaler's product. A customer opening someone else's order gets a 404, not a 403, so they can't tell it exists.
- The client never sends prices. The server reads them from the database.
- Request bodies and URL ids are validated with Zod.
- All SQL uses parameters, nothing is built by joining strings.
- Helmet, CORS limited to the frontend, rate limiting (stricter on login), and a 10kb body limit.
- Errors go through one handler. Unexpected errors return a generic message, and stack traces only show in development.

## Endpoints

Everything is under `/api`, and all but register, login and health need `Authorization: Bearer <token>`.

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /products`, `GET /products/:id`
- `POST /products`, `PUT /products/:id`, `DELETE /products/:id` (staff, wholesalers only for their own)
- `PATCH /products/:id/stock`, `GET /products/:id/stock-history`
- `POST /orders` (customer), `GET /orders/my` (customer), `GET /orders` (staff)
- `GET /orders/:id`, `PATCH /orders/:id/cancel`, `PATCH /orders/:id/status`
- `GET /customers`, `GET /customers/:id` (staff)
- `GET /users`, `POST /users`, `PATCH /users/:id/role` (admin)
- `GET /health`

Order status only goes pending, then confirmed, then shipped. Cancelling has its own endpoint because it has to put stock back.

## Database

Five tables: `users`, `products`, `orders`, `order_items` and `stock_movements`. `order_items` stores the price at the time of the order so changing a price later doesn't change old orders. Products are never really deleted, only marked inactive, because old orders still point to them.

## Code layout

In the backend a request goes route, then middleware, then controller, then service, then database. Controllers only deal with the request and response, and all SQL lives in the services. The frontend follows the same idea: pages call hooks, hooks call the api functions, and those use one Axios instance that adds the token.

## Things I know aren't perfect

- A wholesaler can update the status of any order, even one with only another wholesaler's products in it. I only enforced ownership on products.
- If an admin changes someone's role, it doesn't apply until their token expires, because the role is inside the token.
- `PUT /products/:id` sets stock directly. The stock endpoint is the safer way to change it.
- The token is kept in localStorage. An httpOnly cookie would be safer.
- Rate limit counts are in memory, so they reset on restart.

If I had more time I'd add Redis for shared rate limiting, check the role from the database on each request, and limit wholesalers to orders for their own products.

## Git

I worked on feature branches (auth, products, orders, customers, users, tests, frontend), merged them into `dev`, and then into `main`.

## Use of AI

[Write this yourself, honestly. For example: "I used AI for boilerplate like config files and form layouts, and to help me understand errors. I wrote and understand the main logic: the login and role checks, and the order transaction. I tested the app myself."]



<!-- abhishek890@  abhi@gmail.com -->