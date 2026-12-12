import React from 'react';
import { Link } from 'react-router-dom';
import { FaTimesCircle } from 'react-icons/fa';

const PaymentFailed = () => {
    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
            <div className="surface-card w-full max-w-lg p-8 text-center sm:p-12">
                <div className="mx-auto mb-6 flex h-[76px] w-[76px] items-center justify-center rounded-[25px] bg-red-50">
                    <FaTimesCircle className="text-3xl text-red-500" />
                </div>
                <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-neutral-400">Payment interrupted</p>
                <h1 className="mb-4 text-3xl font-black tracking-[-0.05em] text-neutral-950 sm:text-4xl">Booking failed</h1>
                <p className="mb-8 text-sm leading-7 text-neutral-500">We couldn't process the payment. Check your details and try again.</p>
                <div className="space-y-3">
                    <Link to="/" className="primary-button w-full !bg-red-600 hover:!bg-red-700">
                        Return to Events
                    </Link>
                    <Link to="/dashboard" className="secondary-button w-full">
                        Go to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PaymentFailed;