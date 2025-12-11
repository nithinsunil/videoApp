import { app } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";

app.http("uploadVideo", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    try {
      const body = await request.json();
      const { title, file } = body;

      if (!title || !file) {
        return {
          status: 400,
          jsonBody: { error: "Missing title or file" },
        };
      }

      const buffer = Buffer.from(file, "base64");

      const blobService = BlobServiceClient.fromConnectionString(
        process.env.AZURE_STORAGE_CONNECTION_STRING
      );

      const container = blobService.getContainerClient("videos");
      await container.createIfNotExists();

      const blobName = `${Date.now()}-${title}.mp4`;
      const blobClient = container.getBlockBlobClient(blobName);

      await blobClient.uploadData(buffer, {
        blobHTTPHeaders: { blobContentType: "video/mp4" },
      });

      return {
        status: 200,
        jsonBody: { success: true, url: blobClient.url },
      };
    } catch (error) {
      context.error(error);
      return { status: 500, jsonBody: { error: error.message } };
    }
  },
});
