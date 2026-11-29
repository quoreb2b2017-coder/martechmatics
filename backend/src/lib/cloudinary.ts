import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'
import { v2 as cloudinary } from 'cloudinary'

let configured = false

function configure() {
  if (configured) return
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
  configured = true
}

function folderOf(prefix?: string): string {
  return prefix || process.env.CLOUDINARY_FOLDER || 'martechmatics'
}

function deliveryUrl(filename: string, prefix?: string): string {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  const path = [folderOf(prefix), filename].map((part) => encodeURIComponent(part)).join('/')
  return `https://res.cloudinary.com/${cloud}/image/upload/${path}`
}

function upload(buffer: Buffer, filename: string, prefix?: string): Promise<void> {
  configure()
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folderOf(prefix),
        public_id: filename,
        resource_type: 'image',
        overwrite: true,
        unique_filename: false,
        use_filename: false,
      },
      (error) => (error ? reject(error) : resolve()),
    )
    stream.end(buffer)
  })
}

/** Stores Payload media (including generated sizes) on Cloudinary. */
export const cloudinaryAdapter: Adapter = ({ prefix }) => ({
  name: 'cloudinary',
  handleUpload: async ({ file }) => {
    await upload(file.buffer, file.filename, prefix)
  },
  handleDelete: async ({ filename }) => {
    configure()
    await cloudinary.uploader.destroy(`${folderOf(prefix)}/${filename}`, {
      resource_type: 'image',
    })
  },
  generateURL: ({ filename, prefix: filePrefix }) => deliveryUrl(filename, filePrefix || prefix),
  staticHandler: (_req, { params }) =>
    Response.redirect(deliveryUrl(params.filename, params.prefix || prefix), 302),
})
