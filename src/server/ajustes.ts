import { prisma } from "@/lib/prisma";

export async function lerInterruptores() {
  const row = await prisma.ajusteEstudio.findUnique({ where: { id: 1 } });
  if (row) return { roteiroIa: row.roteiroIa, vozNuvem: row.vozNuvem };
  const criado = await prisma.ajusteEstudio.create({ data: { id: 1 } });
  return { roteiroIa: criado.roteiroIa, vozNuvem: criado.vozNuvem };
}

export async function salvarInterruptor(campo: "roteiroIa" | "vozNuvem", ligado: boolean) {
  await prisma.ajusteEstudio.upsert({
    where: { id: 1 },
    update: { [campo]: ligado },
    create: { id: 1, [campo]: ligado },
  });
}
