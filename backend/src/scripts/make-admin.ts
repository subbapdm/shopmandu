import { eq } from "drizzle-orm";
import { db, pool } from "../db/index.ts";
import { users } from "../db/schema.ts";


const email = process.argv[2]?.trim().toLowerCase();

if(!email){
   console.error("Usage: npm run user:make-admin --- <email>");
   process.exit(1);
}

try {
   const [user] = await db
      .update(users)
      .set({ role: "admin" })
      .where(eq(users.email, email))
      .returning({ email: users.email, role: users.role });

   if(user){
      console.log(`${user.email} is now ${user.role}`);
   } else {
      console.error(`No user found with email ${email}`);
      process.exitCode = 1;
   }
} finally {
   await pool.end();
}