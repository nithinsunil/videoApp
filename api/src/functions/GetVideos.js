import { app } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";

app.http("getVideos", {
  methods: ["GET"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    try {
      const blobService = BlobServiceClient.fromConnectionString(
        process.env.AZURE_STORAGE_CONNECTION_STRING
      );

      const container = blobService.getContainerClient("videos");

      const result = [];
      for await (const blob of container.listBlobsFlat()) {
        result.push({
          name: blob.name,
          url: container.getBlockBlobClient(blob.name).url,
        });
      }

      return {
        status: 200,
        jsonBody: result,
      };
    } catch (error) {
      context.error(error);
      return { status: 500, jsonBody: { error: error.message } };
    }
  },
});
