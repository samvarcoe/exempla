import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export type Mail = { to: string; subject: string; body: string };

export type Inbox = {
    // Where the system under test sends this inbox's mail.
    url: string;
    nextMail: () => Promise<Mail>;
};

export type MailCatcher = {
    inbox: () => Inbox;
    stop: () => Promise<void>;
};

// Any free port, so every process that starts a mail catcher gets one of its own.
const PORT = 0;

type Delivery = { waiting: Mail[]; readers: ((mail: Mail) => void)[] };

const deliver = (delivery: Delivery, mail: Mail): void => {
    const reader = delivery.readers.shift();

    if (reader === undefined) {
        delivery.waiting.push(mail);
    }
    else {
        reader(mail);
    }
};

export const startMailCatcher = async (): Promise<MailCatcher> => {
    const deliveries = new Map<string, Delivery>();

    const server = createServer((request, response) => {
        // The page posts from `file://`, whose origin is `null`. The page reads the response, so it needs this too.
        response.setHeader('Access-Control-Allow-Origin', '*');

        if (request.method === 'OPTIONS') {
            response.setHeader('Access-Control-Allow-Methods', 'POST');
            response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
            response.writeHead(204).end();
            return;
        }

        const delivery = deliveries.get(request.url ?? '');

        if (request.method !== 'POST' || delivery === undefined) {
            response.writeHead(404).end();
            return;
        }

        let body = '';
        request.setEncoding('utf8');
        request.on('data', (chunk: string) => {
            body += chunk;
        });
        request.on('end', () => {
            deliver(delivery, JSON.parse(body) as Mail);
            response.writeHead(202).end();
        });
    });

    try {
        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(PORT, '127.0.0.1', resolve);
        });
    }
    catch (cause) {
        throw new Error('The mail catcher failed to start', { cause });
    }

    const { port } = server.address() as AddressInfo;

    return {
        inbox: () => {
            const path = `/inboxes/${deliveries.size + 1}`;
            const delivery: Delivery = { waiting: [], readers: [] };
            deliveries.set(path, delivery);

            return {
                url: `http://127.0.0.1:${port}${path}`,
                nextMail: () => new Promise((resolve) => {
                    const mail = delivery.waiting.shift();

                    if (mail === undefined) {
                        delivery.readers.push(resolve);
                    }
                    else {
                        resolve(mail);
                    }
                }),
            };
        },
        stop: () => new Promise((resolve, reject) => {
            server.close((error) => (error === undefined ? resolve() : reject(error)));
        }),
    };
};
