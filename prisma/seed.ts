import { PrismaClient } from '@/generated/prisma'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // Clear existing data (in development only)
  if (process.env.NODE_ENV === 'development') {
    console.log('🧹 Clearing existing data...')
    await prisma.notification.deleteMany()
    await prisma.review.deleteMany()
    await prisma.message.deleteMany()
    await prisma.conversationParticipant.deleteMany()
    await prisma.conversation.deleteMany()
    await prisma.toolRequest.deleteMany()
    await prisma.borrowedTool.deleteMany()
    await prisma.tool.deleteMany()
    await prisma.category.deleteMany()
    await prisma.verificationToken.deleteMany()
    await prisma.session.deleteMany()
    await prisma.account.deleteMany()
    await prisma.user.deleteMany()
  }

  // Create categories
  console.log('📂 Creating categories...')
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Power Tools',
        description:
          'Electric and battery-powered tools for construction and DIY projects',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Hand Tools',
        description: 'Manual tools for precision work and general maintenance',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Garden Tools',
        description:
          'Tools for gardening, landscaping, and outdoor maintenance',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Automotive',
        description: 'Tools for car maintenance and repair',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Measuring & Testing',
        description: 'Precision instruments for measuring and testing',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Safety Equipment',
        description: 'Personal protective equipment and safety gear',
      },
    }),
  ])

  // Create users
  console.log('👥 Creating users...')
  const hashedPassword = await bcrypt.hash('password123', 12)

  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: 'John Smith',
        email: 'john@example.com',
        hashedPassword,
        bio: 'DIY enthusiast and weekend warrior. Love working on home improvement projects!',
        isEmailVerified: true,
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sarah Johnson',
        email: 'sarah@example.com',
        hashedPassword,
        bio: 'Professional contractor with 15+ years experience. Happy to share tools with the community.',
        isEmailVerified: true,
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
      },
    }),
    prisma.user.create({
      data: {
        name: 'Mike Chen',
        email: 'mike@example.com',
        hashedPassword,
        bio: 'Automotive mechanic and tool collector. Always looking to help neighbors with car troubles.',
        isEmailVerified: true,
        privacySettings: {
          showEmail: true,
          showLocation: true,
          allowMessages: true,
        },
      },
    }),
    prisma.user.create({
      data: {
        name: 'Emily Davis',
        email: 'emily@example.com',
        hashedPassword,
        bio: 'Gardening enthusiast and landscape designer. Love sharing knowledge and tools!',
        isEmailVerified: true,
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
      },
    }),
    prisma.user.create({
      data: {
        name: 'David Wilson',
        email: 'david@example.com',
        hashedPassword,
        bio: 'Woodworker and craftsman. Building custom furniture and helping others with their projects.',
        isEmailVerified: true,
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
      },
    }),
  ])

  console.log(`✅ Created ${users.length} users`)
  console.log(`✅ Created ${categories.length} categories`)

  // Create tools
  console.log('🔧 Creating tools...')
  const tools = await Promise.all([
    // John's tools
    prisma.tool.create({
      data: {
        name: 'DeWalt 20V Circular Saw',
        description:
          'Professional-grade circular saw with 7-1/4" blade. Perfect for framing and general construction. Includes battery and charger.',
        categoryId: categories[0].id, // Power Tools
        ownerId: users[0].id, // John
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=500',
        ]),
        tags: JSON.stringify(['construction', 'framing', 'dewalt', 'battery']),
      },
    }),
    prisma.tool.create({
      data: {
        name: 'Bosch Hammer Drill',
        description:
          'Heavy-duty hammer drill for concrete and masonry work. Variable speed with hammer action.',
        categoryId: categories[0].id, // Power Tools
        ownerId: users[0].id, // John
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=500',
        ]),
        tags: JSON.stringify(['concrete', 'masonry', 'bosch', 'drilling']),
      },
    }),
    // Sarah's tools
    prisma.tool.create({
      data: {
        name: 'Milwaukee Impact Driver Set',
        description:
          'Professional impact driver with multiple bits and carrying case. Great for deck building and general construction.',
        categoryId: categories[0].id, // Power Tools
        ownerId: users[1].id, // Sarah
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=500',
        ]),
        tags: JSON.stringify([
          'milwaukee',
          'impact',
          'construction',
          'professional',
        ]),
      },
    }),
    prisma.tool.create({
      data: {
        name: 'Table Saw - Cabinet Style',
        description:
          'Professional cabinet table saw with 10" blade and fence system. Perfect for precision woodworking.',
        categoryId: categories[0].id, // Power Tools
        ownerId: users[1].id, // Sarah
        isAvailable: false, // Currently borrowed
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1609205807107-e8ec2120f9de?w=500',
        ]),
        tags: JSON.stringify([
          'woodworking',
          'precision',
          'cabinet',
          'professional',
        ]),
      },
    }),
    // Mike's automotive tools
    prisma.tool.create({
      data: {
        name: 'Socket Set - 120 Piece',
        description:
          'Complete socket set with metric and standard sizes. Includes ratchets, extensions, and carrying case.',
        categoryId: categories[3].id, // Automotive
        ownerId: users[2].id, // Mike
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=500',
        ]),
        tags: JSON.stringify([
          'automotive',
          'sockets',
          'mechanic',
          'complete-set',
        ]),
      },
    }),
    prisma.tool.create({
      data: {
        name: 'Car Jack and Stands',
        description:
          'Heavy-duty hydraulic jack with safety stands. Rated for 3 tons. Essential for car maintenance.',
        categoryId: categories[3].id, // Automotive
        ownerId: users[2].id, // Mike
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=500',
        ]),
        tags: JSON.stringify([
          'automotive',
          'safety',
          'hydraulic',
          'maintenance',
        ]),
      },
    }),
    // Emily's garden tools
    prisma.tool.create({
      data: {
        name: 'Pressure Washer - Electric',
        description:
          '2000 PSI electric pressure washer. Great for cleaning decks, driveways, and outdoor furniture.',
        categoryId: categories[2].id, // Garden Tools
        ownerId: users[3].id, // Emily
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500',
        ]),
        tags: JSON.stringify(['cleaning', 'pressure', 'deck', 'driveway']),
      },
    }),
    prisma.tool.create({
      data: {
        name: 'Chainsaw - 16 inch',
        description:
          'Gas-powered chainsaw for tree trimming and firewood cutting. Includes safety gear and extra chain.',
        categoryId: categories[2].id, // Garden Tools
        ownerId: users[3].id, // Emily
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1544966503-7cc5ac882d5f?w=500',
        ]),
        tags: JSON.stringify([
          'chainsaw',
          'tree-trimming',
          'firewood',
          'gas-powered',
        ]),
      },
    }),
    // David's woodworking tools
    prisma.tool.create({
      data: {
        name: 'Router - Plunge Base',
        description:
          'Variable speed plunge router with multiple bits. Perfect for edge work and decorative cuts.',
        categoryId: categories[1].id, // Hand Tools
        ownerId: users[4].id, // David
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1609205807107-e8ec2120f9de?w=500',
        ]),
        tags: JSON.stringify([
          'woodworking',
          'router',
          'decorative',
          'precision',
        ]),
      },
    }),
    prisma.tool.create({
      data: {
        name: 'Clamp Set - Various Sizes',
        description:
          'Set of 12 clamps in various sizes for woodworking projects. Includes bar clamps and C-clamps.',
        categoryId: categories[1].id, // Hand Tools
        ownerId: users[4].id, // David
        isAvailable: true,
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1609205807107-e8ec2120f9de?w=500',
        ]),
        tags: JSON.stringify([
          'woodworking',
          'clamps',
          'assembly',
          'various-sizes',
        ]),
      },
    }),
  ])

  console.log(`✅ Created ${tools.length} tools`)

  // Create some borrowed tools (active rentals)
  console.log('📋 Creating borrowed tools...')
  const borrowedTools = await Promise.all([
    prisma.borrowedTool.create({
      data: {
        toolId: tools[3].id, // Sarah's table saw
        borrowerId: users[4].id, // David borrowing it
        borrowedAt: new Date('2024-01-15'),
        expectedReturnAt: new Date('2024-01-20'),
        status: 'BORROWED',
        notes: 'Borrowing for weekend woodworking project',
      },
    }),
  ])

  // Create some tool requests
  console.log('🙋 Creating tool requests...')
  const toolRequests = await Promise.all([
    prisma.toolRequest.create({
      data: {
        title: 'Need a Tile Saw for Bathroom Renovation',
        description:
          'Looking for a wet tile saw to cut ceramic tiles for a small bathroom project. Need it for about 3-4 days.',
        categoryId: categories[0].id, // Power Tools
        requesterId: users[0].id, // John
        images: JSON.stringify([]),
        neededFrom: new Date('2024-02-01'),
        neededUntil: new Date('2024-02-04'),
        status: 'ACTIVE',
        expiresAt: new Date('2024-03-01'),
      },
    }),
    prisma.toolRequest.create({
      data: {
        title: 'Looking for Lawn Aerator',
        description:
          'Need a core aerator for spring lawn maintenance. Have about 1/4 acre to cover.',
        categoryId: categories[2].id, // Garden Tools
        requesterId: users[1].id, // Sarah
        images: JSON.stringify([]),
        neededFrom: new Date('2024-03-15'),
        neededUntil: new Date('2024-03-16'),
        status: 'ACTIVE',
        expiresAt: new Date('2024-04-01'),
      },
    }),
    prisma.toolRequest.create({
      data: {
        title: 'Engine Hoist Needed',
        description:
          'Need an engine hoist for a weekend engine swap project. Must be rated for at least 1000 lbs.',
        categoryId: categories[3].id, // Automotive
        requesterId: users[3].id, // Emily
        images: JSON.stringify([]),
        neededFrom: new Date('2024-02-10'),
        neededUntil: new Date('2024-02-12'),
        status: 'ACTIVE',
        expiresAt: new Date('2024-03-01'),
      },
    }),
  ])

  console.log(`✅ Created ${borrowedTools.length} borrowed tools`)
  console.log(`✅ Created ${toolRequests.length} tool requests`)

  console.log('🌱 Database seeding completed successfully!')
  console.log('\n📊 Summary:')
  console.log(`   Users: ${users.length}`)
  console.log(`   Categories: ${categories.length}`)
  console.log(`   Tools: ${tools.length}`)
  console.log(`   Borrowed Tools: ${borrowedTools.length}`)
  console.log(`   Tool Requests: ${toolRequests.length}`)
  console.log('\n🔐 Test user credentials:')
  console.log('   Email: john@example.com')
  console.log('   Password: password123')
  console.log('\n   Other test users:')
  console.log('   sarah@example.com (password123)')
  console.log('   mike@example.com (password123)')
  console.log('   emily@example.com (password123)')
  console.log('   david@example.com (password123)')
  console.log('\n🚀 You can now start the development server with: npm run dev')
}

main()
  .catch(e => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
