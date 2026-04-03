# Mafia V2: The Social Mystery Party Game

Mafia is a modern, real-time implementation of the classic social mystery party game. Play with friends online, manage roles, and survive the night!

## 🚀 Key Features

- **Real-Time Synchronization**: Hybrid SSE (Server-Sent Events) and smart polling for instant state updates.
- **Dynamic Roles**: Support for Mafia, Citizens, Doctor, and Detective.
- **Serverless Ready**: Built with Next.js, optimized for Vercel deployment.
- **Persistent Rooms**: Room state stored in Vercel KV (Redis) for high availability.
- **Mobile Responsive**: Dark-mode first UI that looks great on any device.

## 🛠 Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Storage**: [Vercel KV](https://vercel.com/storage/kv)
- **Real-time**: SSE with fallback to polling

## 🏃 Local Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd mafia-v2
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env.local` file based on `.env.example`:
   ```env
   KV_REST_API_URL=your_upstash_url
   KV_REST_API_TOKEN=your_upstash_token
   NEXT_PUBLIC_USE_ROOM_SSE=1
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

## 🌍 Vercel Deployment

Deployment is optimized for Vercel:

1. **Create a Vercel Project**.
2. **Add Vercel KV Storage** to the project.
3. **Configure Environment Variables** in Vercel settings (they will be automatically linked if you use the Vercel KV integration).
4. **Push to Production**.

For more detailed deployment steps, refer to [DEPLOYMENT.md](./DEPLOYMENT.md).

## 📄 License

This project is licensed under the MIT License.
