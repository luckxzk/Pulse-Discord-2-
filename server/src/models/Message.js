import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, default: '' },
    attachment: {
      url: { type: String, default: '' },
      type: { type: String, enum: ['image', 'video', ''], default: '' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);
