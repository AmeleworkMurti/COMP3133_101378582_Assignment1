
require("dotenv").config();


const uploadRoutes = require("./routes/uploadRoutes");

const { initCloudinary } = require("./config/cloudinary");
const { getUserFromToken } = require("./middlewares/auth");
const { typeDefs, resolvers } = require("./graphql/schema");
const express = require("express");
const http = require("http");
const cors = require("cors");

const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");
const { ApolloServerPluginDrainHttpServer } = require("@apollo/server/plugin/drainHttpServer");

const { connectDB } = require("./config/db");

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  app.use(cors());


  app.use(express.json());

  app.use(uploadRoutes);

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
  });



 await connectDB();

  initCloudinary();

  await server.start();

  app.use(
  "/graphql",
  expressMiddleware(server, {
    context: async ({ req }) => {
      const user = getUserFromToken(req);
      return { user };
    },
  })
);


  const PORT = process.env.PORT || 5000;
  httpServer.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/graphql`);
  });
}

startServer().catch((err) => {
  console.error(" Server failed to start:", err);
  process.exit(1);
});
