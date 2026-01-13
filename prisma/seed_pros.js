const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const password = await bcrypt.hash('password123', 10);

    const pros = [
        {
            name: 'Dr. Sarah Jenkins',
            email: 'sarah.jenkins@mindcare.com',
            bio: 'Senior Clinical Psychologist with 15 years of experience in CBT and trauma recovery.',
            image: 'https://images.unsplash.com/photo-1559839734-2b71f153678e?auto=format&fit=crop&q=80&w=400'
        },
        {
            name: 'Dr. Michael Chen',
            email: 'michael.chen@mindcare.com',
            bio: 'Board-certified Psychiatrist specializing in adolescent mental health and neurodevelopmental disorders.',
            image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
        },
        {
            name: 'Elena Rodriguez, LCSW',
            email: 'elena.r@mindcare.com',
            bio: 'Licensed Clinical Social Worker focused on family therapy and postpartum support.',
            image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=400'
        }
    ];

    for (const pro of pros) {
        const user = await prisma.user.upsert({
            where: { email: pro.email },
            update: {},
            create: {
                name: pro.name,
                email: pro.email,
                password: password,
                role: 'PROFESSIONAL',
                professionalProfile: {
                    create: {
                        bio: pro.bio,
                        image: pro.image
                    }
                }
            }
        });
        console.log(`Upserted professional: ${user.name}`);
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
