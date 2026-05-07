export interface ScanResult {
  text: string;
  metadata?: Record<string, any>;
  confidence: number;
}

export const ScannerService = {
  async scanDocument(imageUri: string): Promise<ScanResult> {
    // Abstracted Google Document AI or similar service call.
    // In actual implementation, this will send the imageUri to a backend service.
    console.log(`Scanning document from URI: ${imageUri}`);
    
    // Simulating network delay and response
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          text: 'Sample Scanned Text',
          metadata: { date: new Date().toISOString() },
          confidence: 0.95
        });
      }, 1000);
    });
  }
};
