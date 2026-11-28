/**
 * Parse flat form data from Flutter (with bracket notation) into nested objects
 * Example: product[name], product[price], product[images] => { product: { name, price, images } }
 */
export function parseFormData(data: any): any {
  const parsed: any = {};

  for (const key in data) {
    const value = data[key];

    // Match bracket notation: fieldName[nestedKey] or fieldName[index]
    const match = key.match(/^([^\[]+)\[([^\]]+)\]$/);

    if (match) {
      const fieldName = match[1]; // e.g., "product"
      const nestedKey = match[2]; // e.g., "name" or "0"

      // Initialize parent object if it doesn't exist
      if (!parsed[fieldName]) {
        parsed[fieldName] = {};
      }

      // If nestedKey is numeric, convert to array format
      if (!isNaN(Number(nestedKey))) {
        if (!Array.isArray(parsed[fieldName])) {
          parsed[fieldName] = [];
        }
        parsed[fieldName][Number(nestedKey)] = value;
      } else {
        // Regular nested object
        parsed[fieldName][nestedKey] = value;
      }
    } else {
      // Direct field, no nesting
      parsed[key] = value;
    }
  }

  // Clean up undefined array elements
  for (const key in parsed) {
    if (Array.isArray(parsed[key])) {
      parsed[key] = parsed[key].filter((item: any) => item !== undefined);
    }
  }

  return parsed;
}

/**
 * Extract URLs from S3 upload response objects
 * Converts array of {url, size, tags, ...} to array of url strings
 */
export function extractS3URLs(uploadedFiles: any[]): string[] {
  if (!Array.isArray(uploadedFiles)) {
    return [];
  }
  return uploadedFiles.map((file) => file.url);
}

/**
 * Normalize campaign data before saving
 * - Parses nested form fields (product[name], product[price], etc.)
 * - Extracts URLs from S3 upload metadata
 * - Calculates budget if perAcceptorAmount and maxAcceptors provided
 */
export function normalizeCampaignData(req: any): any {
  // Parse flat form data into nested structure
  let data = parseFormData(req.body);

  // ========== HANDLE PRODUCT IMAGES ==========
  // S3 middleware stores: req.body.productImages = [{ url: '...', size: ..., ... }]
  if (data.productImages && Array.isArray(data.productImages)) {
    const imageURLs = extractS3URLs(data.productImages);
    if (!data.product) {
      data.product = {};
    }
    if (imageURLs.length > 0) {
      data.product.images = imageURLs;
    }
    delete data.productImages;
  }

  // ========== HANDLE COVER IMAGE ==========
  // S3 middleware stores: req.body.coverImage = [{ url: '...', size: ..., ... }]
  // Or from Flutter forms: req.body.coverImages = [{ url: '...', ... }]
  if (data.coverImage && Array.isArray(data.coverImage) && data.coverImage.length > 0) {
    // Extract URL from first object in array
    const coverImageUrl = typeof data.coverImage[0] === 'string'
      ? data.coverImage[0]
      : data.coverImage[0]?.url;

    if (coverImageUrl) {
      data.coverImage = coverImageUrl; // ✅ Convert to string
    }
  } else if (data.coverImages && Array.isArray(data.coverImages) && data.coverImages.length > 0) {
    // Handle coverImages (plural form)
    const coverImageUrl = typeof data.coverImages[0] === 'string'
      ? data.coverImages[0]
      : data.coverImages[0]?.url;

    if (coverImageUrl) {
      data.coverImage = coverImageUrl; // ✅ Convert to string
      delete data.coverImages;
    }
  }

  // Calculate budget if perAcceptorAmount and maxAcceptors provided
  if (data.perAcceptorAmount && data.maxAcceptors) {
    data.budget = Number(data.perAcceptorAmount) * Number(data.maxAcceptors);
  }

  // Extract creatorId from JWT token (should be injected by middleware)
  if (req.user && req.user._id) {
    data.creatorId = req.user._id;
  }

  // Ensure required fields are properly typed
  if (data.maxAcceptors) data.maxAcceptors = Number(data.maxAcceptors);
  if (data.perAcceptorAmount) data.perAcceptorAmount = Number(data.perAcceptorAmount);
  if (data.budget) data.budget = Number(data.budget);

  // Parse dates if they're strings
  if (typeof data.startDate === 'string') data.startDate = new Date(data.startDate);
  if (typeof data.endDate === 'string') data.endDate = new Date(data.endDate);
  if (typeof data.deadlineDate === 'string') data.deadlineDate = new Date(data.deadlineDate);

  return data;
}
