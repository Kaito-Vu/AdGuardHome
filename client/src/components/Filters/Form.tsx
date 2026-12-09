import React, { useState } from 'react';
import { useForm, Controller, FormProvider } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { validatePath, validateRequiredValue } from '../../helpers/validators';

import { MODAL_OPEN_TIMEOUT, MODAL_TYPE } from '../../helpers/constants';
import filtersCatalog from '../../helpers/filters/filters';
import { FiltersList } from './FiltersList';
import { Input } from '../ui/Controls/Input';
import './FileDropzone.css';

type FormValues = {
    enabled: boolean;
    name: string;
    url: string;
    file?: File | null;
};

const defaultValues: FormValues = {
    enabled: true,
    name: '',
    url: '',
};

type Props = {
    closeModal: () => void;
    onSubmit: (values: FormValues) => void;
    processingAddFilter: boolean;
    processingConfigFilter: boolean;
    whitelist?: boolean;
    modalType: string;
    toggleFilteringModal: ({ type }: { type?: keyof typeof MODAL_TYPE }) => void;
    selectedSources?: Record<string, boolean>;
    initialValues?: FormValues;
};

export const Form = ({
    closeModal,
    processingAddFilter,
    processingConfigFilter,
    whitelist,
    modalType,
    toggleFilteringModal,
    selectedSources,
    onSubmit,
    initialValues,
}: Props) => {
    const { t } = useTranslation();

    const methods = useForm({
        defaultValues: {
            ...defaultValues,
            ...initialValues,
        },
        mode: 'onBlur',
    });
    const { handleSubmit, control, watch } = methods;

    const file = watch('file');
    const isAddingFilter = modalType === MODAL_TYPE.ADD_FILTERS;
    const [isDragActive, setIsDragActive] = useState(false);

    const openModal = (modalType: keyof typeof MODAL_TYPE, timeout = MODAL_OPEN_TIMEOUT) => {
        toggleFilteringModal(undefined);
        setTimeout(() => toggleFilteringModal({ type: modalType }), timeout);
    };

    const openFilteringListModal = () => openModal('CHOOSE_FILTERING_LIST');

    const openAddFiltersModal = () => openModal('ADD_FILTERS');

    return (
        <FormProvider {...methods}>
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="modal-body modal-body--filters">
                    {modalType === MODAL_TYPE.SELECT_MODAL_TYPE && (
                        <div className="d-flex justify-content-around">
                            <button
                                onClick={openFilteringListModal}
                                className="btn btn-success btn-standard mr-2 btn-large">
                                {t('choose_from_list')}
                            </button>

                            <button onClick={openAddFiltersModal} className="btn btn-primary btn-standard">
                                {t('add_custom_list')}
                            </button>
                        </div>
                    )}
                    {modalType === MODAL_TYPE.CHOOSE_FILTERING_LIST && (
                        <FiltersList
                            categories={filtersCatalog.categories}
                            filters={filtersCatalog.filters}
                            selectedSources={selectedSources}
                        />
                    )}
                    {modalType !== MODAL_TYPE.CHOOSE_FILTERING_LIST && modalType !== MODAL_TYPE.SELECT_MODAL_TYPE && (
                        <>
                            <div className="form__group">
                                <Controller
                                    name="name"
                                    control={control}
                                    render={({ field, fieldState }) => (
                                        <Input
                                            {...field}
                                            type="text"
                                            data-testid="filters_name"
                                            placeholder={t('enter_name_hint')}
                                            error={fieldState.error?.message}
                                            trimOnBlur
                                        />
                                    )}
                                />
                            </div>

                            <div className="form__group">
                                <Controller
                                    name="url"
                                    control={control}
                                    rules={{
                                        validate: {
                                            validateRequiredValue: (value) =>
                                                value || file ? undefined : validateRequiredValue(value),
                                            validatePath,
                                        },
                                    }}
                                    render={({ field, fieldState }) => (
                                        <Input
                                            {...field}
                                            type="text"
                                            data-testid="filters_url"
                                            placeholder={t('enter_url_or_path_hint')}
                                            error={fieldState.error?.message}
                                            disabled={Boolean(file)}
                                            trimOnBlur
                                        />
                                    )}
                                />
                            </div>

                            <div className="form__description">
                                {whitelist ? t('enter_valid_allowlist') : t('enter_valid_blocklist')}
                            </div>

                            {isAddingFilter && (
                                <>
                                    <div className="form__description text-center text-uppercase">
                                        {t('form_separator_or')}
                                    </div>

                                    <div className="form__group">
                                        <Controller
                                            name="file"
                                            control={control}
                                            render={({ field: { onChange, onBlur, name, ref } }) => (
                                                <div
                                                    className={clsx('upload-dropzone', {
                                                        'upload-dropzone--active': isDragActive,
                                                        'upload-dropzone--filled': Boolean(file),
                                                    })}
                                                    onDragEnter={(e) => {
                                                        e.preventDefault();
                                                        setIsDragActive(true);
                                                    }}
                                                    onDragOver={(e) => {
                                                        e.preventDefault();
                                                        setIsDragActive(true);
                                                    }}
                                                    onDragLeave={(e) => {
                                                        e.preventDefault();
                                                        setIsDragActive(false);
                                                    }}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        setIsDragActive(false);
                                                        onChange(e.dataTransfer.files?.[0] ?? null);
                                                    }}>
                                                    <input
                                                        type="file"
                                                        name={name}
                                                        ref={ref}
                                                        className="upload-dropzone__input"
                                                        data-testid="filters_file"
                                                        accept=".txt"
                                                        onBlur={onBlur}
                                                        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
                                                    />

                                                    <span className="upload-dropzone__text">
                                                        {file ? file.name : t('upload_filter_file_dropzone')}
                                                    </span>

                                                    {file && (
                                                        <button
                                                            type="button"
                                                            className="upload-dropzone__clear"
                                                            data-testid="filters_file_clear"
                                                            aria-label={t('upload_filter_file_remove')}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onChange(null);
                                                            }}>
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        />
                                    </div>

                                    <div className="form__description">{t('upload_filter_file_hint')}</div>
                                </>
                            )}
                        </>
                    )}
                </div>

                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={closeModal}>
                        {t('cancel_btn')}
                    </button>

                    {modalType !== MODAL_TYPE.SELECT_MODAL_TYPE && (
                        <button
                            type="submit"
                            data-testid="filters_save"
                            className="btn btn-success"
                            disabled={processingAddFilter || processingConfigFilter}>
                            {t('save_btn')}
                        </button>
                    )}
                </div>
            </form>
        </FormProvider>
    );
};
