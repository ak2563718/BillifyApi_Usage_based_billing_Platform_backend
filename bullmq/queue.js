import { Queue } from 'bullmq'
import {redis} from '../config/redis.js'

const usageQueue = new Queue(
    'usage-queue',{
        redis
    }
)

export default usageQueue;