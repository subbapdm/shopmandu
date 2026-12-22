import argon2 from "argon2";

const options = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string>{
   return argon2.hash(password, options);
}

export function verifyPassword(hash: string, password: string): Promise<boolean>{
   return argon2.verify(hash, password);
}


// It defence against someone discovering which emails have accounts by measuring response time (timing attack)
// Email exists, wrong password => about 80ms, because the hash is checked
// Email doesn't exist: about 2 ms, because there's nothing to check
// So this fixes/mimics the same amount of work in both cases
let dummyHash: Promise<string> | undefined;
export function getDummyHash(): Promise<string>{
   return (dummyHash ??= hashPassword("not-a-real-password"));
}