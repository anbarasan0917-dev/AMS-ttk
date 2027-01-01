import { PrismaClient, CategoryType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminUsername = process.env.SEED_ADMIN_USERNAME ?? "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe@123";

  const existingAdmin = await prisma.admin.findUnique({ where: { username: adminUsername } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.admin.create({
      data: { username: adminUsername, passwordHash },
    });
    console.log(`Created initial admin "${adminUsername}". Change this password after first login.`);
  } else {
    console.log(`Admin "${adminUsername}" already exists, skipping.`);
  }

  const incomeCategories = ["Member Contribution", "Other Income", "Additional Collection"];
  const expenseCategories = ["Maintenance", "Electricity", "Rent", "Repairs", "Other Expenses"];

  for (const name of incomeCategories) {
    await prisma.category.upsert({
      where: { categoryName_categoryType: { categoryName: name, categoryType: CategoryType.INCOME } },
      update: {},
      create: { categoryName: name, categoryType: CategoryType.INCOME },
    });
  }

  for (const name of expenseCategories) {
    await prisma.category.upsert({
      where: { categoryName_categoryType: { categoryName: name, categoryType: CategoryType.EXPENSE } },
      update: {},
      create: { categoryName: name, categoryType: CategoryType.EXPENSE },
    });
  }

  console.log("Default categories ensured.");

  const events = ["THIRUVIZHA", "PONGAL"];

  for (const eventName of events) {
    await prisma.event.upsert({
      where: { eventName },
      update: {},
      create: { eventName },
    });
  }

  console.log("Default events ensured.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
