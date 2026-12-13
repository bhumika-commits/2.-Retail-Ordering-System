\# RetailFlow

\### Retail Ordering \& Inventory Management System



RetailFlow is a full-stack web application designed to simplify retail operations through online ordering, product management, customer management, and inventory tracking.



\## Project Overview



RetailFlow provides separate interfaces for customers and administrators. Customers can explore products and place orders, while administrators can manage products, monitor orders, and manage store operations.



\## Key Features



\### Customer Module

\- Customer registration and login

\- Browse available products

\- Add products to cart

\- Place orders

\- View order information



\### Admin Module

\- Admin authentication

\- Dashboard overview

\- Product management

\- Category management

\- Customer management

\- Order management

\- Inventory and stock monitoring

\- Reports and account settings



\## Technology Stack



\*\*Frontend\*\*

\- React.js

\- JavaScript

\- HTML5

\- CSS3

\- Vite



\*\*Backend\*\*

\- C#

\- ASP.NET Core Web API

\- Entity Framework Core

\- JWT Authentication



\*\*Database\*\*

\- Microsoft SQL Server



\*\*Development Tools\*\*

\- Visual Studio Code

\- Git and GitHub

\- npm



\## Project Structure



```text

RetailFlow/

│

├── RetailOrderingSystem.Client/

│   ├── public/

│   ├── src/

│   │   ├── App.jsx

│   │   ├── App.css

│   │   ├── Storefront.jsx

│   │   └── Storefront.css

│   └── package.json

│

├── RetailOrderingSystem/

│   ├── RetailOrderingSystem.API/

│   │   ├── Controllers/

│   │   ├── Migrations/

│   │   ├── Program.cs

│   │   └── appsettings.json

│   │

│   └── RetailOrderingSystem.Core/

│       └── Entities.cs

│

└── README.md

```



\## Installation and Setup



\### 1. Clone the Repository



```bash

git clone https://github.com/bhumika-commits/2.-Retail-Ordering-System.git

```



\### 2. Run the Frontend



```bash

cd RetailOrderingSystem.Client

npm install

npm run dev

```



Open the local URL displayed in the terminal, usually:



`http://localhost:5173`



\### 3. Run the Backend



Open the backend project in a terminal:



```bash

cd RetailOrderingSystem/RetailOrderingSystem.API

dotnet restore

dotnet run

```



Configure the SQL Server connection string and JWT settings in your local configuration before running the application.



\## Database



RetailFlow uses Microsoft SQL Server with Entity Framework Core migrations for database management.



\## Project Objective



The main objective of RetailFlow is to provide a centralized platform for managing retail activities, reducing manual work, and improving the customer ordering experience.



\## Developer



\*\*B.Tech Information Technology\*\*



Project: RetailFlow  

GitHub: \[bhumika-commits](https://github.com/bhumika-commits)



\---



\*RetailFlow – Simplifying Retail Management.\*



