const API_BASE_URL = "http://localhost:8000";

export async function uploadVideo(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Upload failed");
  }

  return response.json();
}

export async function getProject(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}`);

  if (!response.ok) {
    throw new Error("Project not found");
  }

  return response.json();
}

export async function chunkProject(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/chunk`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Chunking failed");
  }

  return response.json();
}

export async function getProjectChunks(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/chunks`);

  if (!response.ok) {
    throw new Error("Failed to fetch chunks");
  }

  return response.json();
}

export async function analyzeScenes(projectId: string) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/analyze-scenes`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Semantic analysis failed");
  }

  return response.json();
}

export async function getEvents(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/events`);

  if (!response.ok) {
    throw new Error("Failed to fetch events");
  }

  return response.json();
}

export async function selectHighlights(projectId: string) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/select-highlights`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Highlight selection failed");
  }

  return response.json();
}

export async function refineHighlights(projectId: string) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/refine-highlights`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Highlight refinement failed");
  }

  return response.json();
}

export async function extractScenes(projectId: string) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/extract-scenes`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Scene extraction failed");
  }

  return response.json();
}

export async function getScenes(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/scenes`);

  if (!response.ok) {
    throw new Error("Failed to fetch scenes");
  }

  return response.json();
}

export async function trackSubjects(projectId: string) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/track-subjects`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Tracking failed");
  }

  return response.json();
}

export async function getTracking(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tracking`);

  if (!response.ok) {
    throw new Error("Failed to fetch tracking");
  }

  return response.json();
}

export async function getTrackingFile(trackingId: number) {
  const response = await fetch(`${API_BASE_URL}/tracking/file/${trackingId}`);

  if (!response.ok) {
    throw new Error("Failed to fetch tracking file");
  }

  return response.json();
}

export async function selectTrackingTarget(
  projectId: string,
  trackingId: number
) {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/tracking/select/${trackingId}`,
    {
      method: "POST",
    }
  );

  if (!response.ok) {
    throw new Error("Failed to select track");
  }

  return response.json();
}

export function getSceneVideoUrl(sceneId: number) {
  return `${API_BASE_URL}/scenes/${sceneId}/video`;
}