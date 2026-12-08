import { randomUUID } from "node:crypto";
import { Model, Types } from "mongoose";
import { hash } from "../common/security/hash.security";
import { FriendRequestStatusEnum } from "../common/enum";
import { ChatModel } from "./model/chat.model";
import { CommentModel } from "./model/comment.model";
import { FriendRequestModel } from "./model/friendRequest.model";
import { PostModel } from "./model/post.model";
import { UserModel } from "./model/user.model";

// Demo data for the public test deployment. Runs only when SEED_DEMO=true
// and only once: it stops if the demo accounts already exist.
export const DEMO_PASSWORD = "Orbit@2026"

const people = [
    { key: "ammar", firstName: "Ammar", lastName: "Shousha", email: "ammar.shousha@example.com", gender: 0 },
    { key: "sara", firstName: "Sara", lastName: "Adel", email: "sara.adel@example.com", gender: 1 },
    { key: "omar", firstName: "Omar", lastName: "Khaled", email: "omar.khaled@example.com", gender: 0 },
    { key: "mariam", firstName: "Mariam", lastName: "Hany", email: "mariam.hany@example.com", gender: 1 },
    { key: "youssef", firstName: "Youssef", lastName: "Nabil", email: "youssef.nabil@example.com", gender: 0 },
    { key: "nour", firstName: "Nour", lastName: "Tarek", email: "nour.tarek@example.com", gender: 1 },
    { key: "karim", firstName: "Karim", lastName: "Fathy", email: "karim.fathy@example.com", gender: 0 },
] as const

type Key = typeof people[number]["key"]
// Plain inserts of seed rows; the typed models expect fields with defaults.
const loose = (model: unknown) => model as Model<Record<string, unknown>>

export const seedDemo = async () => {
    if (await UserModel.exists({ email: people[0].email })) {
        console.log("Demo data already present, skipping seed")
        return
    }
    const password = await hash(DEMO_PASSWORD)
    const now = Date.now()
    const ago = (minutes: number) => new Date(now - minutes * 60_000)

    const id = {} as Record<Key, Types.ObjectId>
    for (const p of people) id[p.key] = new Types.ObjectId()

    const friends: [Key, Key][] = [
        ["ammar", "sara"], ["ammar", "omar"], ["ammar", "mariam"], ["ammar", "karim"],
        ["sara", "omar"], ["sara", "mariam"],
    ]
    const friendsOf = (k: Key) => friends.flatMap(([a, b]) => (a === k ? [id[b]] : b === k ? [id[a]] : []))

    await loose(UserModel).insertMany(people.map((p) => ({
        _id: id[p.key],
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        password,
        gender: p.gender,
        confirmEmail: new Date(),
        friends: friendsOf(p.key),
    })))

    await loose(FriendRequestModel).insertMany([
        ...friends.map(([a, b]) => ({ senderId: id[a], receiverId: id[b], status: FriendRequestStatusEnum.ACCEPTED })),
        { senderId: id.youssef, receiverId: id.ammar, status: FriendRequestStatusEnum.PENDING },
    ])

    const post = (by: Key, content: string, minutes: number, privacy = 0, reactions: [Key, number][] = []) => ({
        _id: new Types.ObjectId(),
        assetsId: randomUUID(),
        content,
        privacy,
        createdBy: id[by],
        reactions: reactions.map(([who, emoji]) => ({ createdBy: id[who], emoji })),
        createdAt: ago(minutes),
        updatedAt: ago(minutes),
    })
    const p1 = post("omar", "Finally shipped the realtime notifications at work. Sockets, Redis pub/sub and a lot of coffee ☕️ Feels good to see it running in production.", 300, 0, [["ammar", 0], ["sara", 2]])
    const p2 = post("mariam", "Weekend reading list:\n• Designing Data-Intensive Applications\n• The Pragmatic Programmer\n\nWhat should I add?", 200, 1, [["sara", 0]])
    const p3 = post("sara", "Golden hour over the Nile from the balcony. Some days the city is just beautiful 🌅", 120, 0, [["ammar", 1], ["omar", 1], ["mariam", 0]])
    const p4 = post("ammar", "Just finished building orbit: auth, friends, posts, comments, GraphQL and realtime chat with Socket.IO, plus a React frontend. Try it and tell me what you think!", 45, 0, [["sara", 1], ["omar", 0], ["mariam", 0], ["karim", 1]])
    await loose(PostModel).insertMany([p1, p2, p3, p4])

    const c1 = new Types.ObjectId()
    await loose(CommentModel).insertMany([
        { _id: c1, postId: p4._id, createdBy: id.sara, content: "This looks amazing, congrats Ammar! 🎉" },
        { postId: p4._id, createdBy: id.omar, content: "Clean work. Which database did you use?" },
        { postId: p4._id, commentId: c1, createdBy: id.ammar, content: "Thank you Sara! 🙏" },
        { postId: p2._id, createdBy: id.ammar, content: "Add Clean Architecture by Uncle Bob 👌" },
    ])

    const msg = (by: Key, content: string, minutes: number) => ({ content, createdBy: id[by], createdAt: ago(minutes), updatedAt: ago(minutes) })
    await loose(ChatModel).insertMany([
        {
            participants: [id.ammar, id.sara, id.omar],
            createdBy: id.ammar,
            group: "Backend squad",
            roomId: "Backend_squad_" + randomUUID(),
            messages: [
                msg("ammar", "Deployed the new chat service, give it a try 🚀", 42),
                msg("sara", "Works great! Messages show up instantly", 40),
                msg("omar", "Same here, GraphQL feed is fast too", 38),
                msg("ammar", "Next up: notifications 👀", 35),
            ],
        },
        {
            participants: [id.sara, id.ammar],
            createdBy: id.sara,
            messages: [
                msg("sara", "Hey Ammar! Saw your post about orbit", 30),
                msg("ammar", "Thanks Sara 😄 what do you think?", 28),
                msg("sara", "The dark mode is beautiful honestly", 27),
                msg("ammar", "Plum palette, took a while to get right", 25),
            ],
        },
    ])
    console.log(`Demo data seeded: ${people.length} users, password ${DEMO_PASSWORD}`)
}
