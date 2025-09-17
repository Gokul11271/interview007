"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText, X, CheckCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import apiClient from "@/lib/api-client"

interface FileUploadProps {
  organizationId: string
  onUploadComplete?: () => void
}

interface UploadFile {
  file: File
  progress: number
  status: "pending" | "uploading" | "success" | "error"
  error?: string
}

export function FileUpload({ organizationId, onUploadComplete }: FileUploadProps) {
  const [files, setFiles] = useState<UploadFile[]>([])
  const [error, setError] = useState("")

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map((file) => ({
      file,
      progress: 0,
      status: "pending" as const,
    }))
    setFiles((prev) => [...prev, ...newFiles])
    setError("")
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const uploadFile = async (index: number) => {
    const fileItem = files[index]
    if (!fileItem) return

    setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, status: "uploading", progress: 0 } : f)))

    try {
      const response = await apiClient.uploadDocument(organizationId, fileItem.file)

      if (response.error) {
        setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, status: "error", error: response.error } : f)))
      } else {
        setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, status: "success", progress: 100 } : f)))
        onUploadComplete?.()
      }
    } catch (err) {
      setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, status: "error", error: "Upload failed" } : f)))
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const uploadAll = async () => {
    const pendingFiles = files.map((f, index) => ({ ...f, index })).filter((f) => f.status === "pending")

    for (const fileItem of pendingFiles) {
      await uploadFile(fileItem.index)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
              isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
            )}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">{isDragActive ? "Drop files here" : "Drag & drop files here"}</p>
            <p className="text-muted-foreground mb-4">or click to select files (PDF, DOC, DOCX - max 10MB)</p>
            <Button variant="outline">Select Files</Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {files.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Files to Upload</h3>
              <Button onClick={uploadAll} disabled={!files.some((f) => f.status === "pending")}>
                Upload All
              </Button>
            </div>

            <div className="space-y-3">
              {files.map((fileItem, index) => (
                <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{fileItem.file.name}</p>
                    <p className="text-xs text-muted-foreground">{(fileItem.file.size / 1024 / 1024).toFixed(2)} MB</p>
                    {fileItem.status === "uploading" && <Progress value={fileItem.progress} className="mt-2" />}
                    {fileItem.status === "error" && fileItem.error && (
                      <p className="text-xs text-destructive mt-1">{fileItem.error}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {fileItem.status === "success" && <CheckCircle className="h-5 w-5 text-green-500" />}
                    {fileItem.status === "pending" && (
                      <Button size="sm" onClick={() => uploadFile(index)} disabled={fileItem.status === "uploading"}>
                        Upload
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeFile(index)}
                      disabled={fileItem.status === "uploading"}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
