from google import genai
from dotenv import load_dotenv
import os
import time

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

VIDEO_PATH = r"storage/chunks/057683b3-6c2c-4ad8-ac2a-f0d0bd509799_mdtp.mp4/057683b3-6c2c-4ad8-ac2a-f0d0bd509799_mdtp_1_8.mp4"


print("Uploading video...")

video_file = client.files.upload(
    file=VIDEO_PATH
)

print("Upload complete.")
print("Waiting for Gemini processing...")


while video_file.state.name == "PROCESSING":

    time.sleep(5)

    video_file = client.files.get(
        name=video_file.name
    )

    print(
        f"Current state: {video_file.state.name}"
    )


print("Video ready.")
print("Sending prompt...")


response = client.models.generate_content(
    model="gemini-3.1-flash-lite",
    contents=[
        video_file,
        """
        Analyze this promotional video.

        Return:

        1. Short summary
        2. 3 potentially high-impact scenes

        Format:

        {
          "summary":"",
          "scenes":[
            {
              "start":0,
              "end":0,
              "reason":""
            }
          ]
        }
        """
    ]
)

print("\n========== RESPONSE ==========\n")
print(response.text)